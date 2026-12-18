# Logbook

Engineering notes with a public guestbook and an owner-only editor.

## Publish a post

Sign in as the repository owner. In the blog’s admin panel, choose **New post on GitHub**. Give the issue a title such as `[FPGA] Reading a timing diagram`. Write the body in Markdown and drag images into the editor. Make sure the issue has the `post` label, then click **Create**. Refresh the blog to see the post. No new deployment is needed.

The built-in editor supports live previews, publishing, and editing. Sign in with a fine-grained GitHub token limited to the blog repository with read and write access to Issues. The editor keeps the token in memory. Reloading or leaving signs you out and discards unsaved text. Keep the token out of files, chats, and comments.

## Manage posts and replies

- Close an issue to remove its post from the blog. The issue and its comments stay public on GitHub. Reopen it to republish. To delete a post permanently, use **Delete issue** on GitHub.
- Anyone can read the blog. Visitors can sign in to GitHub to reply in the guestbook (issue #1) or comment on a post. Replies appear on the corresponding page. Use GitHub to moderate comments or lock a discussion.
- The blog checks the repository, GitHub user ID, owner status, label, and issue state before displaying a post. It excludes issues by other accounts, pull requests, and comments from the post list. Only trusted maintainers should have write access to the repository because they can change these checks.

## Maintenance

The site asks search engines not to index its pages. Both the repository and discussion threads are public.

GitHub Pages serves the root of the main branch. The site reads posts from GitHub Issues. If the GitHub API rate limit interrupts loading, open the repository’s Issues tab and filter for open issues with the **post** label.

Run `python -m http.server 3000` to preview locally. Run `node --test test/access.mjs` with Node.js 22.12 or later to check the publishing rules. The site bundles marked 18.4.2 and DOMPurify 3.5.1 for Markdown rendering. Their licenses are in `assets/lib`.
