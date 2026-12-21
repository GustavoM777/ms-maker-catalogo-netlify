import {mkdirSync,cpSync,writeFileSync} from 'node:fs';
const dest='public/video-engine/v012';
mkdirSync(dest,{recursive:true});
cpSync('node_modules/@ffmpeg/ffmpeg/dist/umd',dest,{recursive:true});
cpSync('node_modules/@ffmpeg/core/dist/umd',dest,{recursive:true});
writeFileSync(dest+'/licencas.txt','FFmpeg.wasm wrapper (MIT): https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.12.15\nFFmpeg core 0.12.10 (GPL-2.0-or-later): https://github.com/ffmpegwasm/ffmpeg.wasm/tree/v0.12.10\nCódigo-fonte e instruções de compilação: https://github.com/ffmpegwasm/ffmpeg.wasm\nFFmpeg: https://ffmpeg.org/legal.html\nLicença GPL: https://www.gnu.org/licenses/old-licenses/gpl-2.0.html\n');
