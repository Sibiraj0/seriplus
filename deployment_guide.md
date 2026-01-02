# Step-by-Step Deployment Guide for SeriPlus

This guide will help you host your SeriPlus application on the internet for free using **Render**.

## Prerequisites
1.  A [GitHub](https://github.com/) account.
2.  A [Render](https://render.com/) account (you can sign up with GitHub).
3.  Your **Google Gemini API Key** handy.

---

## Step 1: Upload Your Code to GitHub

1.  **Log in to GitHub** and click the **+** icon (top right) -> **New repository**.
2.  Name it `seriplus-hackathon` (or any name), select generic settings (Public or Private), and click **Create repository**.
3.  **Open your terminal** (in VS Code or Command Prompt) inside your project folder (`e:\plue`).
4.  Run these commands one by one to push your code:

    ```bash
    git init
    git add .
    git commit -m "Initial upload for hackathon"
    git branch -M main
    git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/seriplus-hackathon.git
    git push -u origin main
    ```
    *(Replace `<YOUR_GITHUB_USERNAME>` with your actual username and ensure the URL matches the one shown on your new GitHub repo page)*.

---

## Step 2: Deploy on Render

1.  **Log in to Render Dashboard**.
2.  Click **New +** -> **Web Service**.
3.  Select **Build and deploy from a Git repository**.
4.  Connect your GitHub account if asked, then find and select your `seriplus-hackathon` repository.
5.  **Configure the build**:
    *   **Name**: `seriplus-app` (or unique name)
    *   **Region**: Closest to you (e.g., Singapore)
    *   **Branch**: `main`
    *   **Runtime**: `Python 3`
    *   **Build Command**: `pip install -r requirements.txt`
    *   **Start Command**: `gunicorn app:app`
    *   **Instance Type**: `Free`

6.  **Add Environment Variables** (Critical Step):
    *   Scroll down to the "Environment Variables" section.
    *   Click **Add Environment Variable**.
    *   **Key**: `GOOGLE_API_KEY`
    *   **Value**: Paste your actual Google Gemini API key here (starting with `AIza...`).

7.  Click **Create Web Service**.

---

## Step 3: Success!

Render will now build your app. It might take 2-5 minutes.
Watch the logs. Once it says "Your service is live", click the link provided (e.g., `https://seriplus-app.onrender.com`).

**Share this link!** This is your accessible link for the hackathon.
