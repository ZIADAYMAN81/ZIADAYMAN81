# Portfolio website

My portfolio and CV: https://ziadayman81.github.io/ZIADAYMAN81/

Plain HTML, CSS and JavaScript, with no build step.

- **Opening:** a loss surface drawn on a canvas. Clicking it runs gradient descent with momentum from that point.
- **Search demo:** a JavaScript port of the BM25 engine from [rag-docs-assistant](https://github.com/ZIADAYMAN81/rag-docs-assistant), searching 1,280 passages of the scikit-learn User Guide in the browser. It returns the same top five results as the Python version on all 200 test questions.
- **Accessibility:** works with the keyboard, respects the reduced-motion setting, and has dark and light themes.

To run it locally: `python -m http.server`, then open http://localhost:8000.

`data/passages.json` comes from the scikit-learn User Guide, © the scikit-learn developers, under the [BSD 3-Clause licence](data/LICENSE_scikit-learn.txt).
