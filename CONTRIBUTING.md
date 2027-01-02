# Contributing

Thanks for helping improve this project. Please read our [Code of Conduct](./CODE_OF_CONDUCT.md) before participating. To report a conduct concern privately, follow the [reporting instructions](./CODE_OF_CONDUCT.md#reporting-an-issue).

## Report a bug

Search [existing issues](https://github.com/tvcsantos/docker-images/issues) first. If you find a match, add any new details there. Otherwise, open an issue with the following information.

- The image name and digest, your Docker version, operating system and processor architecture
- The smallest `docker run` command or Compose file that reproduces the problem
- What you expected and what happened instead
- Whether the original image has the same problem
- Relevant logs or screenshots with credentials and personal information removed

If the original image behaves the same way, report the problem to its maintainers instead.

## Suggest an image or tool

Describe the task you're trying to complete, which image you use today and what it's missing. Discuss new images and changes that affect existing users in an issue before starting work. Small fixes and documentation edits can go straight to a pull request.

## Add or change an image

Each image needs a folder with a `Dockerfile` and a matching entry in [`manifest.json`](./manifest.json). For a new image, add an entry with these fields.

- `id` is the folder name. It also becomes the published image name.
- `image` is the original image and tag, such as `hotio/radarr:latest`. Use the same one in the `FROM` line of your `Dockerfile`.
- `registry` is `ghcr.io` for images on GitHub Container Registry. Leave it out for Docker Hub, and write official images with their `library/` prefix, such as `library/alpine:latest`. Other registries aren't supported.

Leave out `platforms`. The [publish workflow](./.github/workflows/ci-publish.yml) fills it in and keeps it up to date.

The workflow runs daily and can also be started manually by a maintainer. It compares the digests in `manifest.json` with the original image, then rebuilds and publishes every platform if any of them changed. Editing a `Dockerfile` alone doesn't trigger a new build. To publish such a change before the original image is next updated, a maintainer can run the workflow manually with the rebuild option selected. This rebuilds every image from scratch.

Add new images to the [available images](./README.md#available-images) table too.

## Submit a pull request

1. Fork the repository if you need write access. Clone your fork and create a branch from `main`.
2. Follow the [development instructions](./README.md#development) to set up your environment.
3. Keep the change focused and update the documentation when behavior changes.
4. Build each image you changed and check that the added tools run. Pull requests have no automated checks, so include the commands you used. For documentation edits, preview the rendered Markdown and check the links.
5. Open a pull request explaining the problem, your solution and how you verified it. Link related issues and mention any checks you couldn't run.

If a reviewer asks for changes, push updates to the same branch and explain how to verify the revised behavior.
