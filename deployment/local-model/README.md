# Optional self-hosted summarizer

The published Worker does not run a language model. It can optionally use a server-owned OpenAI-compatible inference endpoint such as llama.cpp server or Ollama's compatibility endpoint. This integration requires no visitor API key and sends no Authorization header. Do not expose an unrestricted inference service to the Internet: put it behind your own gateway with network restrictions, rate limits and resource limits.

Configure the Site's server environment only:

- `LOCAL_MODEL_URL`: HTTPS service base, or full `/v1/chat/completions` URL, accessible from the Worker.
- `LOCAL_MODEL_NAME`: actual model name served by that host.

A screenshot's `http://localhost:8081` is not reachable from a hosted Worker and is deliberately rejected. Run the model on a separately managed machine, with sufficient memory for the selected weights and an appropriate model license. No model is bundled, downloaded or activated automatically. Current publication has no model host configured.

Only the current public search question and up to three retrieved snippets are supplied for optional summarization. No complete conversation, curated personal timeline or maker project is transmitted. The model gets quoted evidence and instructions to state missing information. If absent, slow, unreachable, malformed or oversized, the existing deterministic excerpt summary remains available. Numeric/date tools and ordinary emotional replies continue locally. Model output is plain text; it cannot execute tools or navigate.

Before activation, verify the actual host, access controls, capacity, model behavior, Traditional Chinese responses and grounding with your own deployment. Preparing this adapter does not establish an inference service or guarantee LLM-level reasoning.
