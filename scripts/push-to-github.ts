import { getUncachableGitHubClient } from '../server/githubClient';

async function pushToGitHub() {
  const repoName = 'AidMate';
  
  console.log('Getting GitHub client...');
  const octokit = await getUncachableGitHubClient();
  
  console.log('Getting authenticated user...');
  const { data: user } = await octokit.users.getAuthenticated();
  console.log(`Authenticated as: ${user.login}`);
  
  let repoExists = false;
  try {
    await octokit.repos.get({
      owner: user.login,
      repo: repoName,
    });
    repoExists = true;
    console.log(`Repository ${repoName} already exists`);
  } catch (error: any) {
    if (error.status === 404) {
      console.log(`Creating new repository: ${repoName}`);
      await octokit.repos.createForAuthenticatedUser({
        name: repoName,
        description: 'EMS AI Assistant - A subscription-based AI tool for EMTs and paramedics',
        private: false,
        auto_init: false,
      });
      console.log(`Repository created: https://github.com/${user.login}/${repoName}`);
    } else {
      throw error;
    }
  }
  
  console.log('\nRepository is ready!');
  console.log(`\nTo push your code, run these commands in the Shell:`);
  console.log(`\n  git remote add github https://github.com/${user.login}/${repoName}.git`);
  console.log(`  git push -u github main`);
  console.log(`\nOr if the remote already exists:`);
  console.log(`  git push github main`);
}

pushToGitHub().catch(console.error);
