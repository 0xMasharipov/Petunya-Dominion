export const GITHUB_REPO='0xMasharipov/Petunya-Dominion';
export const RELEASES_URL=`https://github.com/${GITHUB_REPO}/releases/latest`;
export const RELEASE_API=`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`;
export interface Release {tag_name:string;html_url:string;published_at:string;body:string;assets:{name:string;size:number;browser_download_url:string}[]}
export function releaseDownloads(release:Release){
 const valid=(asset:Release['assets'][number])=>asset.browser_download_url.startsWith(`https://github.com/${GITHUB_REPO}/releases/download/`);
 return {windows:release.assets.find(a=>valid(a)&&/Windows-x64-Setup\.exe$/i.test(a.name)),linux:release.assets.find(a=>valid(a)&&/Linux-(?:x64|x86_64)\.AppImage$/i.test(a.name)),macos:release.assets.find(a=>valid(a)&&/macOS-universal\.dmg$/i.test(a.name))};
}
export type Platform='windows'|'linux'|'macos';
export function platformFromAgent(agent:string):Platform{return /Macintosh|Mac OS X/i.test(agent)&&!/iPhone|iPad/i.test(agent)?'macos':/Linux|X11/i.test(agent)&&!/Android/i.test(agent)?'linux':'windows'}
