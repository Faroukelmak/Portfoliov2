---
title: How you teach a model to use tools
date: 2026-12-11
excerpt: A model that searches the web or calls an API is really just writing text. How you teach it to do that well, explained simply with the Hugging Face course on training agents.
tags: [Agents, LLM, Post-training, Hugging Face]
---

When an AI assistant searches the web, runs code or checks your calendar, it feels like it "acts". In reality, a language model can only do one thing, write text. So how do the big labs end up with models that use tools correctly, several times in a row, and recover when something fails?

Hugging Face just opened a free course on this, the [Training Agents Course](https://huggingface.co/learn/training-agents-course/unit0/introduction). This article explains the principle, with no code and an everyday example.

## The model doesn't run anything, it asks

Take an assistant that has a weather tool. You ask it whether you should take an umbrella in Lyon tomorrow.

The model doesn't visit a weather site. It simply writes, in an agreed format, something like "I want to call the weather tool with the city Lyon". A program around the model reads that request, actually calls the weather service, then pastes the result back into the conversation.

That surrounding program is called the **harness**. The model plus its harness is what we call an **agent**. When people say they train an agent, they don't touch the harness or the tools. Only the model changes, so it writes better requests and better answers.

## An agent doesn't answer once, it loops

A classic chatbot gets a question and answers. An agent chains steps. It asks for a tool, reads the result, decides what to do next, and starts again until it can answer.

<figure class="viz-fig">
<div class="viz" data-viz="agent-rollout"></div>
<figcaption>The first call fails because of a typo. The model reads the error, fixes it, then answers.</figcaption>
</figure>

That whole exchange, from the question to the final answer, is called a **trace**. It's the raw material of training. You no longer teach the model to give one good answer, you teach it to run a good trace from start to finish.

Notice when the score arrives too. You only know whether the agent did well at the very end, when its answer is checked. This idea matters later.

## Starting point, a model that can only write

Everything starts with **pretraining**. The model reads a huge amount of text and learns to guess the next word. At that stage it can continue a sentence, but it can't follow instructions or use a tool reliably.

Everything that comes after is called **post-training**. That's where it learns to be an assistant, then an agent. The models you use every day all go through this stage, often several times.

## The model only learns from its own lines

During training, the model is shown complete traces. But not every line is equal. The user's question and the weather tool's answer weren't written by the model. It has to learn to **read** them, not to make them up.

So you do something simple. The model receives the whole conversation, but it's only corrected on the lines it wrote itself.

<figure class="viz-fig">
<div class="viz" data-viz="loss-mask"></div>
<figcaption>The purple lines are the ones the model is corrected on. The rest is context.</figcaption>
</figure>

Without this, the model would end up inventing tool results itself, for example announcing rain without asking anything. In the course example, out of a 321-token trace, only 79 tokens are used to correct the model.

## Three ways to learn

To understand the three main methods, picture an apprentice cook.

- They can **watch a chef** cook and repeat exactly the same moves. That's supervised fine-tuning, or SFT.
- They can **cook themselves** while the chef, standing next to them, says at every move what they would have done. That's distillation.
- They can **cook alone** and get a score when the dish is served. That's reinforcement learning, or RL.

<figure class="viz-fig">
<div class="viz" data-viz="training-signals"></div>
<figcaption>The three methods share the same shape. What changes is who does the task and where the lesson comes from.</figcaption>
</figure>

Big labs combine these methods. A model often goes through an imitation phase, then reinforcement, sometimes over several rounds, and small models are often distilled from large ones.

## How the examples to imitate are made

The first method needs thousands of successful traces. Writing them by hand would take forever. The trick is to let a bigger, stronger model do the work and record what it does.

In the course, a large model (Qwen3-32B) solves small programming exercises, and every exercise comes with automatic tests. It tries each exercise four times, and only the attempts that pass every test are kept.

<figure class="viz-fig">
<div class="viz" data-viz="rejection-sampling"></div>
<figcaption>464 exercises, 4 attempts each. Out of 1,856 attempts, 1,380 succeed and become the examples to imitate.</figcaption>
</figure>

This filtering is called **rejection sampling**. The tests act as an automatic grader. That's why code is such a good training ground, you can always check whether the answer is right.

## What it gives, and what it hides

A small model (Qwen3-1.7B) is then trained to imitate those 1,380 traces. The score measures the share of tests passed. Before, the small model was at about 48%. After barely five minutes of training, it reaches about 72%. The large model is at 87%. The small one closed a good part of the gap.

The course also shows two less visible effects.

**It recovers less well after an error.** The trained model makes mistakes less often, but when it does, it fixes them less well than before. The reason makes sense. The large model rarely made mistakes, so almost no example showed how to recover from one. You learn badly what you've never seen.

**It forgets a bit of the rest.** On math problems it never saw again during training, its score drops slightly. Specializing has a cost, and you have to measure it.

That's exactly why labs don't stop at imitation. With reinforcement, the model learns from **its own attempts**, mistakes included.

## Why a score at the end makes everything harder

In reinforcement learning, the agent only gets its score once the task is done. Think of a football match won 1 to 0. You know the team won, but which pass, twenty minutes earlier, really made the difference?

It's the same problem for an agent that made ten tool calls before answering. Finding which steps deserve the credit is called **credit assignment**, and it's one of the hard parts of training agents. The next units of the course are dedicated to it, with an isolated environment for every attempt of the agent.

## The three methods side by side

| | Imitate (SFT) | Get corrected (distillation) | Try (RL) |
|---|---|---|---|
| Needs a stronger model | :yes: | :yes: | :no: |
| Needs an automatic score | :no: | :no: | :yes: |
| The model learns from its own mistakes | :no: | :yes: | :yes: |
| The lesson comes at every word | :yes: | :yes: | :no: |

## Going further

The Hugging Face course publishes its units as it goes. The next ones cover distillation, reinforcement learning, and training on longer tasks, like analyzing data files. The exercises run on Hugging Face machines, so no GPU is needed at home.

If you remember one thing, make it this. A model that uses tools isn't magic. It has seen a huge number of traces, it has been corrected on its own lines, and it has been scored on the final result.
