---
title: The OWASP Top 10 for LLM Applications 2026, risk by risk
date: 2026-12-04
excerpt: OWASP has published the 2026 edition of its Top 10 risks for LLM applications. The ten risks explained simply, and placed on the path of a request, from the user's question to the output.
tags: [AI Security, OWASP, LLM, RAG, Agents]
---

An LLM application is more than the model. Between the user's question and the displayed answer, the request goes through a document store, a prompt assembled by the application, sometimes tools, then an interface that shows the result. Every step is a possible way in for an attacker.

**OWASP** (Open Worldwide Application Security Project) lists these ways in its **Top 10 for LLM Applications**. The 2026 edition, published in August 2026 by the OWASP GenAI Security Project, is the first one built on real incidents. The authors compiled 7,714 of them and weighed them against the community vote, which keeps about three quarters of the weight in the ranking.

Two things to know before we start.

- **The rank is an average priority**, computed across all applications. It does not tell you what is most serious in yours. An application without tools is barely exposed to LLM03, even though it ranks third.
- **The number is an identifier tied to the edition.** Write `LLM03:2026`, always with the year.

## The path of a request

Take a classic RAG application, with an agent that can call tools. The user asks a question. The retriever looks for useful passages in the vector store. The application assembles the prompt (hidden instructions, passages, question) and sends it to the model. The model can call tools, then it produces a response that the application displays or passes to another system.

Here is where each of the ten risks enters that path.

<figure class="viz-fig">
<div class="viz" data-viz="owasp-flow"></div>
<figcaption>Each step lights up with the risks that concern it. Some risks show up in more than one place.</figcaption>
</figure>

## The ten risks

### LLM01 · Prompt Injection

The model does not tell an instruction apart from data. Any text it reads can change its behavior, whether that text comes from the user, a retrieved page, a tool output, an image, an audio file or its memory.

**Where it enters.** In the user's question (direct injection) and in retrieved documents (indirect injection). The second one is the sneakier, because the user never asked for anything malicious.

<figure class="viz-fig">
<div class="viz" data-viz="injection-paths"></div>
<figcaption>On the left, the attack is in the question. On the right, it hides in a page the application fetches on its own.</figcaption>
</figure>

**An example.** A web page the assistant has to summarize contains a hidden instruction. It makes the assistant insert a Markdown image whose URL carries the content of the conversation.

**The first defense.** OWASP proposes the *Rule of Two*. An agent that combines untrusted input, access to sensitive data and the ability to act on the outside world must be restricted, with human approval for each action. Privileged or irreversible actions always go through a confirmation.

### LLM02 · Sensitive Information Disclosure

Confidential data leaves through a channel its owner never authorized. The final answer, of course, but also the arguments sent to a tool, reasoning traces, logs, embeddings, and even response time or text length.

**Where it enters.** In the assembled context, meaning everything given to the model, and in the response, everything that comes out of it.

**An example.** A support bot, pushed by an injection, prints its system prompt and the API key written in it.

**The first defense.** Check access rights inside the retrieval query itself, before a passage reaches the model. Filtering after generation cannot undo a document the model has already read. And keep secrets out of the prompt.

### LLM03 · Excessive Agency

As soon as an LLM has tools, a wrong, ambiguous or manipulated output can turn into an action. The causes are always the same, too many functions, too many permissions or too much autonomy.

**Where it enters.** In the agent's tools and actions.

**An example.** An assistant that reads emails and can also send them receives a crafted email, then forwards the whole inbox to the attacker. More mundane, a database tool holds `UPDATE` and `DELETE` rights when the task only needs `SELECT`.

**The first defense.** Give the minimum tools and rights, act under the user's identity, and check authorization in regular code. You do not ask the model whether an action is allowed.

### LLM04 · Supply Chain

The model, its adapters, datasets, conversion services and dependencies often come from third parties. Any of them can be tampered with or replaced.

**Where it enters.** In the model and in everything used to build and deploy it.

**An example.** A pipeline loads a model by its name alone. The original account disappears, an attacker takes over the same name and publishes a trapped model that runs code when it loads.

**The first defense.** Keep a signed inventory of models, adapters and datasets (SBOM and AI-BOM), and reference every artifact by its digest rather than by a tag that can change.

### LLM05 · Data and Model Poisoning

The data used to train, fine-tune or feed the model is manipulated so that it learns harmful behavior. Once learned, that behavior is often hard to fix without retraining.

**Where it enters.** In training and fine-tuning data, in published weights, and in the RAG document store.

**An example.** Tampered documents in an internal knowledge base surface in answers and drive bad decisions.

**The first defense.** Track where data and models come from, validate what comes in, and treat chat templates and tokenizer configs as security-relevant code.

### LLM06 · Unbounded Consumption

Every call costs compute and money. Without limits, an attacker can exhaust resources, blow up the bill or extract the model through sheer volume of queries. All at a very low cost on their side.

**Where it enters.** In the model and the infrastructure that serves it, especially when an agent chains calls.

**An example.** A malicious tool drives an agent into an endless loop of tool calls, burning tokens at every turn.

**The first defense.** Limit by tokens and not only by number of requests, set a spending cap that halts inference, and give every agent run a maximum number of steps, a time limit and a budget.

### LLM07 · Misinformation

A wrong but credible answer becomes dangerous when it triggers a decision, a workflow or an agent action. The error then turns into an action.

**Where it enters.** In the response, as soon as it is used for more than reading.

**An example.** A coding assistant recommends a package that does not exist. An attacker registered it in advance, and the developer installs it.

**The first defense.** Check a claim against a reliable source before acting, validate tool arguments before running them, and require approval for high-impact actions.

### LLM08 · Hidden Context Exposure

The application puts things in the context that the user does not see, such as the system prompt, internal rules or tool descriptions. These can be extracted or inferred, and OWASP advises assuming they will be.

**Where it enters.** In the assembled prompt.

**An example.** Through repeated questions, an attacker gets the list of tools and their parameters. They now know exactly what to target with an injection.

**The first defense.** No credentials or sensitive settings in the hidden context, and no security that relies only on an instruction in the prompt. Rights and filters are checked in code, outside the model.

### LLM09 · Vector and Embedding Weaknesses

The similarity search layer, between the data and the prompt, has its own weaknesses. They exploit the geometry of embeddings rather than the model's obedience, and many work even when the retrieved content looks harmless.

**Where it enters.** In the vector store and the retriever.

**An example.** A backup of the vector store sits in a misconfigured cloud bucket. The attacker rebuilds a large part of the original texts from the vectors, personal data included. An embedding is not anonymous data.

**The first defense.** Filter by user or tenant inside the index query, protect embeddings like the source documents, and never return raw similarity scores to the client.

### LLM10 · Improper Output Handling

The model's output goes to other systems, a browser, a SQL database, a shell, an email template. If it is not validated, whoever controls the prompt also controls what runs next (XSS, SSRF, code execution).

**Where it enters.** In everything that consumes the response.

<figure class="viz-fig">
<div class="viz" data-viz="output-exfil"></div>
<figcaption>A Markdown image is enough to leak data. With a domain allowlist, the same response triggers nothing.</figcaption>
</figure>

**An example.** A feature turns user requests into SQL and runs the query without review. A request to drop every table can go through.

**The first defense.** Treat the model's output as untrusted input, encode it for its destination (HTML, parameterized SQL queries), and turn off automatic loading of Markdown images by default.

## The summary

| Risk | Where it enters | First defense |
|---|---|---|
| LLM01 Prompt Injection | Question, documents, tools | Rule of Two, human approval |
| LLM02 Sensitive Information Disclosure | Context, response | Rights checked before retrieval |
| LLM03 Excessive Agency | Tools | Least privilege, authorization in code |
| LLM04 Supply Chain | Model, dependencies | Signed inventory, artifacts by digest |
| LLM05 Data and Model Poisoning | Data, weights, RAG store | Data provenance and validation |
| LLM06 Unbounded Consumption | Model, infrastructure | Token limits, spending cap |
| LLM07 Misinformation | Response | Check before acting |
| LLM08 Hidden Context Exposure | Assembled prompt | No secrets in hidden context |
| LLM09 Vector and Embedding Weaknesses | Vector store, retriever | Filtering inside the index query |
| LLM10 Improper Output Handling | Output | Output treated as untrusted |

## Key takeaways

- **The model is only one point on the path.** Most risks enter before it, through documents and the prompt, or after it, through tools and the output.
- **An instruction in the prompt does not replace a check in code.** Rights, limits and filters are enforced outside the model.
- **As soon as the model acts**, with tools, memory and real effects, OWASP also points to a second reference, the Top 10 for Agentic Applications. The two are meant to be read together.

The next articles will take each zone of the path and show how to secure it in practice.

## Sources

- [OWASP GenAI LLM Top 10 2026](https://genai.owasp.org/resource/owasp-genai-llm-top-10-2026/), the official document
- [OWASP GenAI Security Project](https://genai.owasp.org/)
