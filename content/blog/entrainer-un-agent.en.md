---
title: How you train an AI agent, explained with the Hugging Face course
date: 2026-12-11
excerpt: An agent doesn't produce one answer but a loop of tool calls. What that changes for training, from the trace to the loss mask, and what a first fine-tune on a stronger model's traces actually gives.
tags: [Agents, Post-training, SFT, Hugging Face]
---

Hugging Face opened a free course, the [Training Agents Course](https://huggingface.co/learn/training-agents-course/unit0/introduction), on a question many teams hit after plugging an LLM into tools. The model copes, but not well enough. How do you make it better **inside its own agent loop**, and not only on isolated answers?

This article goes through the ideas of the units published so far (0 to 2) and explains them step by step. All the numbers come from the course.

## Why train your own agent

You can perfectly well call a large model through an API. The course gives three reasons to do otherwise.

- The data can't leave, or the model has to run locally.
- At high volume, a small model costs far less per token.
- On a narrow task, a small trained model can match a large general one.

## Post-training in two sentences

A **pretrained** model has read a huge amount of text and predicts the next token. It can continue text, but it doesn't follow instructions or use tools reliably.

**Post-training** is everything that comes after and turns it into an assistant that solves tasks. Three methods dominate, supervised fine-tuning (SFT), distillation and reinforcement learning (RL). Real models combine them in whatever order suits them.

## What changes with an agent

A chat model answers once, and that answer is the training example. An agent works in a loop. It calls a tool, reads the result, decides what to do next, and starts again until it answers without calling a tool.

The course's running example is a small coding agent. The model is [Qwen3-1.7B](https://huggingface.co/Qwen/Qwen3-1.7B), the tasks come from MBPP (about 1,000 short Python exercises with tests), and the only tool is `run_python`, which runs code in a persistent Python session.

<figure class="viz-fig">
<div class="viz" data-viz="agent-rollout"></div>
<figcaption>The first attempt crashes, the model reads the error and fixes it. The score only arrives at the very end.</figcaption>
</figure>

The second call doesn't define `is_not_prime` again, and it still works. The function was created before the error and the session keeps it, so importing `math` was enough.

## The vocabulary, once and for all

Agent words get used loosely. The course fixes one meaning for each.

| Term | What it is in the example |
|---|---|
| Model | Qwen3-1.7B, text in and text out, nothing else |
| Scaffolding | The task prompt and the description of the `run_python` tool |
| Harness | The loop that calls the model, runs its tool calls and decides when to stop (six turns at most) |
| Environment | The server that runs the code and the tests at the end |
| Rollout | One run of the agent on one task, from start to answer |
| Trajectory | The record of that rollout, with every message and every tool result |
| Trace | A stored trajectory, usually in a training dataset |
| Reward | The share of tests the final function passes |

Training an agent, in the course's sense, means updating **the model's weights** so it does better inside that harness. The scaffolding, the harness and the environment don't change.

## The trace seen by your code, then by the model

On the code side, a trace is a plain list of messages. The tool definition is passed separately.

```python
messages = [
    {"role": "user",
     "content": "Task: Write a function to find the shared elements "
                "from the given two lists."},
    {"role": "assistant", "content": "", "tool_calls": [{
        "type": "function",
        "function": {
            "name": "run_python",
            "arguments": {"code": "def similar_elements(a, b):\n"
                                  "    return tuple(set(a) & set(b))"},
        },
    }]},
    {"role": "tool", "content": "(4, 5)\n"},
    {"role": "assistant",
     "content": "The function returns the shared elements."},
]
```

The model never sees this list. The **chat template** in its tokenizer turns it into one string, which you get with `tokenizer.apply_chat_template(messages, tools=tools, tokenize=False)`.

```output What the model receives (simplified)
<|im_start|>system
# Tools ... run_python ...<|im_end|>
<|im_start|>user
Task: Write a function to find the shared elements ...<|im_end|>
<|im_start|>assistant
<tool_call>{"name": "run_python", "arguments": {...}}</tool_call><|im_end|>
<|im_start|>user
<tool_response>(4, 5)</tool_response><|im_end|>
<|im_start|>assistant
The function returns the shared elements.<|im_end|>
```

Three details matter for training. The tools become part of the system prompt. A tool call is just JSON text between two tags, which the harness has to parse. And the tool result comes back **inside a `user` turn**, even though the model didn't write it.

## Learning only from what the model wrote

Train on the whole string and the model also learns to "write" the tool results, which makes no sense. It has to learn to read them.

The fix is called a **loss mask**. All the text stays in the input, but the error is only computed on the tokens the assistant produced.

<figure class="viz-fig">
<div class="viz" data-viz="loss-mask"></div>
<figcaption>Of the 321 tokens in this trace, only the 79 written by the model are used for training.</figcaption>
</figure>

The 79 tokens don't even include the role headers, which the template adds on its own. Everything else (system prompt, task, tool result) is context only.

## Three ways to learn, one shape

Every method in the course follows the same pattern. Rollouts produce trajectories, and a trainer uses them to update the weights. What changes is who runs the rollouts and which signal comes with them.

<figure class="viz-fig">
<div class="viz" data-viz="training-signals"></div>
<figcaption>SFT copies a stronger model, distillation follows its probabilities, RL learns from the model's own scored attempts.</figcaption>
</figure>

RL raises a problem specific to agents. The score only arrives after the last turn, and one number doesn't say which turn helped. Working out which step deserves the credit is called the **credit assignment** problem.

## First method, SFT on a teacher's traces

Writing hundreds of multi-turn traces by hand would be slow and expensive. The shortcut is to let a stronger model do the task and record what it does. The recipe has three steps.

**Step A, pick a teacher.** The course uses [Qwen3-32B](https://huggingface.co/Qwen/Qwen3-32B), which scores 0.873 in this harness, against about 0.49 for Qwen3-1.7B. Its Apache 2.0 license allows training on its outputs, which isn't true of every commercial API.

**Step B, run it in the same harness.** Same prompt, same tool, same six-turn limit. The traces then look exactly like the runs you want from the student.

**Step C, keep only the good runs.** Every problem has tests. A trace is kept only if all of them pass. This is **rejection sampling**.

<figure class="viz-fig">
<div class="viz" data-viz="rejection-sampling"></div>
<figcaption>464 training problems, 4 attempts each. Out of 1,856 attempts, 1,380 pass every test and become the dataset.</figcaption>
</figure>

Training and evaluation problems come from different MBPP splits. If evaluation problems leaked into the traces, the score would go up without the model getting better.

## The result, and what it hides

After about five minutes of training on those 1,380 traces, the student goes from 0.480 to 0.719. The gain is +0.239, with a 95% interval between +0.194 and +0.283. It closes about 60% of the gap to its teacher.

```output Evaluation in the same job, 257 problems
Qwen3-1.7B (base)        0.480
Qwen3-1.7B after SFT     0.719
gain                    +0.239   [+0.194, +0.283]
problems                139 better, 23 worse, 95 tied
```

Two extra measurements show what the score alone doesn't.

**Recovery after an error drops.** The trained model makes fewer tool errors, but when it makes one, it fixes it less often. The base model recovers in 26 to 33% of cases depending on the job, the SFT model in 13 to 22%. The reason is in the data. The teacher rarely makes mistakes, and only 4.7% of the kept traces contain an error. The student almost never saw how to recover.

**The model forgets a little elsewhere.** On GSM8K, math problems never seen in training, the score goes from 0.838 to 0.796. Measuring what you didn't train on is part of the evaluation.

The course insists on one simple rule. Evaluate the base model and the trained model **in the same job**, on held-out problems, with the same harness. From one job to the next, the same model can move by a few hundredths with nothing changed.

## The three methods side by side

| | SFT | Distillation | RL |
|---|---|---|---|
| Needs a stronger model | :yes: | :yes: | :no: |
| Needs a reward | :no: | :no: | :yes: |
| The model learns from its own attempts | :no: | :yes: | :yes: |
| Signal for every token | :yes: | :yes: | :no: |
| Course unit | 2 | 3 | 4 to 6 |

## What's next in the course

Units 3 to 7 are coming out gradually. On-policy distillation, RL with GRPO, multi-turn environments on data analysis, training at scale through a real agent harness, then a final project on Qwen3.5-2B.

Every exercise runs on HF Jobs, so no personal GPU is needed. Reading the course is free, doing every exercise in Units 1 to 6 costs about $21 to $22.50 of compute. A Fundamentals certificate validates a trained model that gains at least 0.03 over the base model.
