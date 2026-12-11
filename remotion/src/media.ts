// staticFile() that also works on Remotion Lambda.
//
// On this PC (and in the live preview) every media path in the props, such as
// 'projects/<name>/raw/clip.mp4' or 'assets/music/x.mp3', is served from public/,
// exactly like Remotion's own staticFile().
//
// On Lambda the footage is not in the deployed site. The editor bridge uploads the files
// the edit uses to the private S3 bucket and passes `__mediaUrls` in the input props:
// { '<path as written in the props>': '<short-lived signed S3 link>' }. Those links are
// used instead, so footage never has to be public.
import {getInputProps, staticFile as remotionStaticFile} from 'remotion';

let urls: Record<string, string> | null | undefined;

const mediaUrls = (): Record<string, string> | null => {
	if (urls === undefined) {
		try {
			const props = getInputProps() as {__mediaUrls?: Record<string, string>} | null;
			urls = props?.__mediaUrls ?? null;
		} catch {
			urls = null; // the Player (live preview) has no input props
		}
	}
	return urls;
};

export const staticFile = (p: string): string => {
	const m = mediaUrls();
	return m?.[p] ?? m?.[p.replace(/\\/g, '/')] ?? remotionStaticFile(p);
};
