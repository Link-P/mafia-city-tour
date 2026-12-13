// Only lip and mouth-corner positions are needed. Correct for the video aspect ratio.
export function mouthRatio(face,width,height){
 if(!face?.[308]||!width||!height)return 0;
 const distance=(a,b)=>Math.hypot((face[a].x-face[b].x)*width,(face[a].y-face[b].y)*height);
 const span=distance(78,308);
 return span>width*.035?distance(13,14)/span:0;
}
export class BiteDetector {
 since=null;
 update(face,width,height,time){
  const gap=mouthRatio(face,width,height);
  if(gap<.25){this.since=null;return false;}
  this.since??=time;
  return time-this.since>=150;
 }
}
export async function loadTracker(){
 const {FilesetResolver,FaceLandmarker}=await import('./assets/vision/vision_bundle.js');
 const files=await FilesetResolver.forVisionTasks(new URL('./assets/vision/wasm',import.meta.url).href);
 return FaceLandmarker.createFromOptions(files,{
  baseOptions:{modelAssetPath:new URL('./assets/vision/face.task',import.meta.url).href,delegate:'CPU'},
  runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.55,
  minFacePresenceConfidence:.55,minTrackingConfidence:.5
 });
}
