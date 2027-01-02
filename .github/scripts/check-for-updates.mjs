import fs from 'node:fs/promises';
import axios from 'axios';

// linux/arm64 and linux/arm64/v8 are the same platform, so drop the redundant variant.
const normalizeVariant = (architecture, variant) =>
    architecture === 'arm64' && variant === 'v8' ? undefined : variant || undefined;

// Compares the digests in manifest.json with the registry, writes updatedManifest.json
// and returns the platforms to build as a comma-separated string, or an empty string when
// nothing changed. Any change returns every platform, because publishing only some of them
// would drop the others from the tag.
export default async function checkForUpdates({ core }) {
    const { CONFIGURATION_ID, GH_TOKEN } = process.env;

    core.info(`Checking for updates for configuration ${CONFIGURATION_ID}`);

    const manifest = JSON.parse(await fs.readFile('manifest.json', 'utf8'));

    // find configuration with id
    const configuration = manifest.find(c => c.id === CONFIGURATION_ID);
    const image = configuration.image;
    const registry = configuration.registry;
    let platforms = configuration.platforms;
    const [imageName, tag] = image.split(':');
    if (!platforms) {
        platforms = [];
        configuration.platforms = platforms;
    }

    core.info(`Checking for updates for image ${image}`);

    let data;
    switch (registry) {
        case 'ghcr.io': {
            core.info(`Checking on GitHub Container Registry`);
            // 1. Request an anonymous pull token for this repo
            const tokenResp = await axios.get('https://ghcr.io/token', {
              params: {
                service: 'ghcr.io',
                scope: `repository:${imageName}:pull`
              },
              auth: { username: "oauth2", password: GH_TOKEN }
            });
            const token = tokenResp.data.token;
            core.info("Received token for ghcr.io");

            // 2. Check the manifest for the given tag
            const manifestUrl = `https://ghcr.io/v2/${imageName}/manifests/${tag}`;
            const manifestResp = await axios.get(manifestUrl, {
              headers: {
                Authorization: `Bearer ${token}`,
                Accept: 'application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json, application/vnd.docker.distribution.manifest.v2+json'
              }
            });
            const images = manifestResp.data.manifests.map(manifest => {
                const {digest, platform} = manifest;
                const {os, architecture, variant} = platform;
                return {
                    architecture,
                    os,
                    variant,
                    digest
                };
            });
            data = {images};
            break;
        }
        case undefined: {
            core.info(`Checking on Docker Hub`);
            const result = await axios.get(`https://registry.hub.docker.com/v2/repositories/${imageName}/tags/${tag}/`);
            data = result.data;
            break;
        }
        default:
            throw new Error(`Unsupported registry: ${registry}`);
    }

    core.info(`Received data for image ${image}: ${JSON.stringify(data, null, 2)}`);

    const supportedPlatforms = [];
    let updateRequired = false;

    for (const hubImage of (data.images || [])) {
        const {architecture, os, digest} = hubImage;
        const variant = normalizeVariant(architecture, hubImage.variant);

        // Skip attestations (unknown/unknown) and platforms the Linux runner can't build
        if (os !== 'linux' || architecture === 'unknown') {
            core.info(`Skipping unsupported platform ${os}/${architecture}`);
            continue;
        }

        let platform = platforms.find(p =>
            p.architecture === architecture &&
            p.os === os &&
            normalizeVariant(p.architecture, p.variant) === variant
        );

        if (!platform) {
            platform = {architecture, os, ...(variant && {variant})};
            configuration.platforms.push(platform);
        }

        const platformId = [os, architecture, variant].filter(Boolean).join('/');
        supportedPlatforms.push(platformId);

        if (platform.digest !== digest) {
            core.info(`Image ${image} has a new digest for platform ${platformId}. Update required.`);
            platform.digest = digest;
            updateRequired = true;
        } else {
            core.info(`Image ${image} has the same digest for platform ${platformId}.`);
        }
    }

    await fs.writeFile('updatedManifest.json', JSON.stringify(manifest, null, 2));
    return updateRequired ? supportedPlatforms.join(',') : '';
}
