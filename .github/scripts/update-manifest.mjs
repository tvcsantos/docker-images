import fs from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';

const MAX_ATTEMPTS = 5;

const readJson = async path => JSON.parse(await fs.readFile(path, 'utf8'));

// Commits the platforms found by check-for-updates.mjs to manifest.json.
// Other images may update the manifest at the same time, so this applies only the current
// image's platforms to the latest version and retries if another push wins.
export default async function updateManifest({ core, exec }) {
    const { CONFIGURATION_ID, GITHUB_REF_NAME } = process.env;

    const updatedManifest = await readJson('updatedManifest.json');
    const { platforms } = updatedManifest.find(c => c.id === CONFIGURATION_ID);

    await exec.exec('git', ['config', '--local', 'user.email', 'github-actions[bot]@users.noreply.github.com']);
    await exec.exec('git', ['config', '--local', 'user.name', 'github-actions[bot]']);

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
        await exec.exec('git', ['fetch', '--depth=1', 'origin', GITHUB_REF_NAME]);
        await exec.exec('git', ['reset', '--hard', 'FETCH_HEAD']);

        const manifest = (await readJson('manifest.json')).map(c =>
            c.id === CONFIGURATION_ID ? { ...c, platforms } : c
        );
        await fs.writeFile('manifest.json', JSON.stringify(manifest, null, 2));

        const { stdout: changes } = await exec.getExecOutput('git', ['status', '--porcelain', '--', 'manifest.json']);
        if (!changes) {
            core.info('No changes to commit');
            return;
        }

        await exec.exec('git', ['add', 'manifest.json']);
        await exec.exec('git', ['commit', '-m', 'feat: update manifest']);

        const exitCode = await exec.exec('git', ['push', 'origin', `HEAD:${GITHUB_REF_NAME}`], { ignoreReturnCode: true });
        if (exitCode === 0) {
            return;
        }

        core.info(`Push attempt ${attempt} of ${MAX_ATTEMPTS} failed`);
        await sleep(1000 + Math.random() * 4000);
    }

    throw new Error('Could not push the updated manifest');
}
