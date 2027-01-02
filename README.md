<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/banner-dark.svg">
  <img alt="docker-images: the images you use, plus the tools they’re missing" src="./.github/assets/banner-light.svg">
</picture>

<p align="center">
  <a href="https://github.com/tvcsantos/docker-images/actions/workflows/ci-publish.yml"><img alt="Publish workflow status" src="https://img.shields.io/github/actions/workflow/status/tvcsantos/docker-images/ci-publish.yml?branch=main&label=publish"></a>
  <a href="https://hub.docker.com/r/tvcsantos/radarr"><img alt="Docker Hub pulls for tvcsantos/radarr" src="https://img.shields.io/docker/pulls/tvcsantos/radarr?label=radarr%20pulls"></a>
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/github/license/tvcsantos/docker-images"></a>
</p>

# docker-images

Ready-to-run Docker images that add missing tools to existing ones and are rebuilt when the originals change.

## Motivation

You find a container image that does almost everything you need. Then a script fails with `ffmpeg: not found`. You open a shell in the container, install the tool and everything works, until the next update replaces the container and your fix disappears with it.

The lasting answer is to build your own image, but now you have something to look after. Every time the original gets an update, yours falls behind until you remember to rebuild it.

This project takes over that chore. Each image here starts from one people already use, adds what was missing and checks every day whether the original has changed. You pull it like any other image, and the extra tool is still there after you update.

## Key features

- **Keep your tools after an update.** The extras are part of the image, so a script that needs `ffmpeg` still finds it when you recreate the container.
- **Stay current without rebuilding.** When the original image gets a new version, a fresh extended one is published for you to pull.
- **Keep the setup you know.** The original app and its settings stay as they were, so you can follow its existing documentation.
- **Use it on the hardware you have.** Images are available for Intel and AMD machines as well as ARM devices, such as a 64-bit Raspberry Pi or an Apple silicon Mac.

### Available images

| Image | Based on | Adds |
| --- | --- | --- |
| [`tvcsantos/radarr`](https://hub.docker.com/r/tvcsantos/radarr) | [`ghcr.io/hotio/radarr`](https://hotio.dev/containers/radarr/) | `ffmpeg`, for scripts that convert or process video |

## Quick start

Start [Radarr](https://radarr.video/), a movie collection manager, with `ffmpeg` ready for your scripts to use. You’ll need [Docker](https://docs.docker.com/get-started/get-docker/) installed and running.

Start the container. Radarr’s settings are kept in a Docker volume named `radarr-config`, so they survive updates.

```sh
docker run -d --name radarr -p 7878:7878 -v radarr-config:/config tvcsantos/radarr:latest
```

Check that `ffmpeg` is available inside it.

```sh
docker exec radarr ffmpeg -version
```

You should see a line starting with `ffmpeg version`. Give Radarr a few seconds to start, then open <http://localhost:7878> to set it up.

To go further, see the following guides.

- [Container settings](https://hotio.dev/containers/radarr/) for media folders, file permissions, time zones and Docker Compose
- [Custom scripts](https://wiki.servarr.com/radarr/custom-scripts) for running your own scripts from Radarr
- [Radarr documentation](https://wiki.servarr.com/radarr) for using the app and troubleshooting

## Development

You’ll need Git and Docker. Each image has its own folder containing a `Dockerfile`.

### Get the source

```sh
git clone https://github.com/tvcsantos/docker-images.git
cd docker-images
```

### Build an image

```sh
docker build --pull -t radarr:local radarr
```

### Check the result

There’s no automated test suite, so confirm that the added tool runs in the image you built.

```sh
docker run --rm --entrypoint ffmpeg radarr:local -version
```

The build worked if this prints the `ffmpeg` version. To try the whole app, use the [quick start](#quick-start) command with `radarr:local` in place of `tvcsantos/radarr:latest`.

See [Add or change an image](./CONTRIBUTING.md#add-or-change-an-image) to learn how images are registered and published.

## Contributing

Thanks for helping improve docker-images! Before you get started, take a look at our [contributing guide](./CONTRIBUTING.md) and [Code of Conduct](./CODE_OF_CONDUCT.md).

## License

docker-images is available under the [MIT License](./LICENSE). The software inside each image keeps its own license.
