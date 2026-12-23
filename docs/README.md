# Portfolio website

My portfolio and CV: https://ziadayman81.github.io/ZIADAYMAN81/

Plain HTML, CSS and JavaScript, with no build step.

- **Opening:** a loss surface drawn on a canvas. Clicking it runs gradient descent with momentum from that point.
- **What I can do:** 1,280 dots that rearrange as you scroll. The data is real: cars my [price model](https://github.com/ZIADAYMAN81/used-car-price-prediction) never trained on with its own estimates (random sample, $5,000 to $125,000), [Hairify's](https://github.com/ZIADAYMAN81/hairify) official test results, and a t-SNE map of the guide's passages. The last step is a picture of a full-stack request; clicking a seat sends one.
- **Search demo:** a JavaScript port of the BM25 engine from [rag-docs-assistant](https://github.com/ZIADAYMAN81/rag-docs-assistant), searching 1,280 passages of the scikit-learn User Guide in the browser. It returns the same top five results as the Python version on all 200 test questions.
- **Before and after:** a line to drag between two photos, with four results of [hairify-web-app](https://github.com/ZIADAYMAN81/hairify-web-app), chosen from 27 painted for this page. The people in `hair/` don't exist: an image model invented them. The pictures are cropped but not retouched.
- **Accessibility:** works with the keyboard, respects the reduced-motion setting, and has dark and light themes.

To run it locally: `python -m http.server`, then open http://localhost:8000.

The cars in `data/dots.json` are cars.com listings [collected by KTHESAT](https://huggingface.co/datasets/KTHESAT/usa-used-car-market-cars-com), under CC BY 4.0.

`data/passages.json` comes from the scikit-learn User Guide, © the scikit-learn developers, under the [BSD 3-Clause licence](data/LICENSE_scikit-learn.txt).
