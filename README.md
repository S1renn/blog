# S1renn’s Engineering Notes

[Read the blog](https://s1renn.github.io/blog/) · [Manage posts](https://s1renn.github.io/blog/admin/) · [Guestbook](https://s1renn.github.io/blog/#guestbook)

## Publish a post

Sign in to GitHub as S1renn and open [a new post](https://github.com/S1renn/blog/issues/new?labels=post&title=%5BNotes%5D%20). Give the issue a title such as `[FPGA] Reading a timing diagram`. Write the body in Markdown and drag images into the editor. Make sure the issue has the `post` label, then click **Create**. Refresh the blog to see the post. No new deployment is needed.

The [built-in editor](https://s1renn.github.io/blog/admin/) supports live previews, publishing, and editing. Sign in with a fine-grained GitHub token limited to `S1renn/blog` with read and write access to Issues. The editor keeps the token in memory. Reloading or leaving signs you out and discards unsaved text. Keep the token out of files, chats, and comments.

## Manage posts and replies

- Close an issue to remove its post from the blog. The issue and its comments stay public on GitHub. Reopen it to republish. To delete a post permanently, use **Delete issue** on GitHub.
- Anyone can read the blog. Visitors can sign in to GitHub to reply in the [guestbook](https://github.com/S1renn/blog/issues/1) or comment on a post. Replies appear on the corresponding page. Use GitHub to moderate comments or lock a discussion.
- The blog checks the repository, GitHub user ID, owner status, label, and issue state before displaying a post. It excludes issues by other accounts, pull requests, and comments from the post list. Only trusted maintainers should have write access to the repository because they can change these checks.

## Maintenance

GitHub Pages serves the root of the main branch. The site reads posts from GitHub Issues. If the GitHub API rate limit interrupts loading, visit the [post list on GitHub](https://github.com/S1renn/blog/issues?q=is%3Aissue+is%3Aopen+author%3AS1renn+label%3Apost).

Run `python -m http.server 3000` to preview locally. Run `node --test test/access.mjs` with Node.js 22.12 or later to check the publishing rules. The site bundles marked 18.4.2 and DOMPurify 3.5.1 for Markdown rendering. Their licenses are in `assets/lib`.
