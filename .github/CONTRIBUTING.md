# Contributing

Contributions, bug reports and suggestions are welcome. You do not need direct repository access: fork the repository, create a branch and open a pull request against `main`.

## Propose a change

1. For a substantial feature or calculation change, open an issue first to discuss the intended behaviour and scope.
2. Make a focused change on your fork. Follow the [development guide](../docs/development.md), preserve existing character data and keep unrelated changes separate.
3. Run the build, type check and regressions for the affected area. Include a reproducing regression for a behaviour fix. The full suite is reserved for releases.
4. Explain the problem, resulting behaviour, checks actually run and any remaining limits in your pull request. Include screenshots for visible changes and primary sources for changed game mechanics.

Never commit account exports, bank data, credentials, local caches or packaged builds. Use synthetic data in examples and screenshots. Keep source and attribution obligations intact.

## Review and merging

Owen (`@Lolager23`) owns review of every file, including `CODEOWNERS`. Contributions require owner approval; new changes dismiss old approvals, and review discussions must be resolved. Only the repository owner can merge into `main`. Direct pushes, force pushes and deletion of `main` are restricted. Auto-merge is disabled.

The owner's exception is limited to pull requests, so Owen can also merge his own work without GitHub's impossible requirement to approve his own pull request. Contributors cannot use that exception. Future changes should go through pull requests rather than direct pushes to `main`.

Merging into `main` automatically deploys the website. Publishing a Windows release is a separate maintainer action; a contribution does not automatically create a desktop release.
