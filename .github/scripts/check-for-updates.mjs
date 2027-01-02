import fs from 'node:fs/promises';
import axios from 'axios';

// Compares the digests in manifest.json with the registry, writes updatedManifest.json
// and returns the platforms to rebuild as a comma-separated string.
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
                const {os, architecture} = platform;
                return {
                    architecture,
                    os,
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

    const platformsToUpdate = [];

    for (const hubImage of (data.images || [])) {
        const {architecture, os, digest} = hubImage;

        let platform = platforms.find(p => p.architecture === architecture && p.os === os);

        if (!platform) {
            platform = {architecture, os};
            configuration.platforms.push(platform);
        }

        const platformId = `${platform.os}/${platform.architecture}`;

        if (platform.digest !== digest) {
            core.info(`Image ${image} has a new digest for platform ${platformId}. Update required.`);
            platform.digest = digest;
            platformsToUpdate.push(platformId);
        } else {
            core.info(`Image ${image} has the same digest for platform ${platformId}. No update required.`);
        }
    }

    await fs.writeFile('updatedManifest.json', JSON.stringify(manifest, null, 2));
    return platformsToUpdate.join(',');
}
