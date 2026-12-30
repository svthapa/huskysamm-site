# huskysamm.com — Updated Website Code

## How to Deploy Over Your Existing Repo
1. Keep your existing `assets/` folder (all your photos and `2XIMEndureBeyondBorders.pdf`) and your existing `data/results.json`.
2. Copy the files from this zip into your repository root (`index.html`, `training.html`, `coaching.html`, `results.html`, `projects.html`, `contact.html`, `css/styles.css`, `js/main.js`, `js/training.js`, `data/training.json`, `scripts/sync_races.py`).
3. Commit and push to deploy.

## How to Add New Training Plans or Training Tips
- **Option A (Visual Coach Studio):** Open `/training`, click **"+ Add Plan or Tip (Coach Studio)"**, fill out the form, preview it live, click **"Download training.json"**, and replace `data/training.json` in your repo.
- **Option B (Direct Edit):** Open `data/training.json` directly in your editor and append an object to `"plans"` or `"tips"`.
