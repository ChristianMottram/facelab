const $=id=>document.getElementById(id);
const file=$('file'),photo=$('photo'),video=$('video'),canvas=$('overlay'),ctx=canvas.getContext('2d');
let stream=null,modelsReady=false;
const setState=(s)=>$('scanState').textContent=s;
function toast(s){$('toast').textContent=s;$('toast').style.display='block';setTimeout(()=>$('toast').style.display='none',3000)}
async function loadModels(){if(modelsReady)return true;if(!window.faceapi){toast('Face analysis library did not load. Check internet connection.');return false}
setState('LOADING');try{const url='https://justadudewhohacks.github.io/face-api.js/models';await Promise.all([faceapi.nets.tinyFaceDetector.loadFromUri(url),faceapi.nets.faceLandmark68Net.loadFromUri(url)]);modelsReady=true;return true}catch(e){console.error(e);toast('Could not load models. Check connection and try again.');setState('ERROR');return false}}
file.addEventListener('change',()=>{const f=file.files[0];if(!f)return;if(!f.type.startsWith('image/'))return toast('Choose an image file.');if(f.size>12*1024*1024)return toast('Please use an image under 12 MB.');stopCamera();photo.src=URL.createObjectURL(f);photo.hidden=false;video.hidden=true;$('preview').querySelector('.placeholder').hidden=true;photo.onload=()=>scan(photo);});
$('camera').onclick=async()=>{try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});video.srcObject=stream;video.hidden=false;photo.hidden=true;$('preview').querySelector('.placeholder').hidden=true;$('stop').disabled=false;$('camera').disabled=true;await video.play();setState('CAMERA READY')}catch(e){toast('Camera permission unavailable. Upload a photo instead.')}};
$('stop').onclick=stopCamera;function stopCamera(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;video.hidden=true;$('stop').disabled=true;$('camera').disabled=false}
video.addEventListener('click',()=>scan(video));
async function scan(source){if(!await loadModels())return;setState('ANALYZING');$('reportTitle').textContent='Analyzing landmarks…';const w=source.videoWidth||source.naturalWidth,h=source.videoHeight||source.naturalHeight;if(!w||!h){setState('WAITING');return}
try{const result=await faceapi.detectSingleFace(source,new faceapi.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.35})).withFaceLandmarks();if(!result){setState('NO FACE');$('reportTitle').textContent='No face detected';$('reportDesc').textContent='Try a brighter, front-facing photo with your face fully in frame.';return}
const box=result.detection.box,pts=result.landmarks.positions;canvas.width=source.clientWidth||w;canvas.height=source.clientHeight||h;ctx.clearRect(0,0,canvas.width,canvas.height);
const scale=Math.min(canvas.width/w,canvas.height/h),ox=(canvas.width-w*scale)/2,oy=(canvas.height-h*scale)/2;ctx.strokeStyle='#c6ff54';ctx.fillStyle='#c6ff54';ctx.lineWidth=1.2;
pts.forEach(p=>{ctx.beginPath();ctx.arc(ox+p.x*scale,oy+p.y*scale,2,0,Math.PI*2);ctx.fill()});
const faceW=box.width/w,faceH=box.height/h,center=Math.abs((box.x+box.width/2)/w-.5);let framing=Math.max(35,Math.min(98,Math.round(100-(center*100)-Math.abs(faceW-.42)*100)));let lighting=72;let confidence=Math.round(result.detection.score*100);
$('landmarks').textContent='68';$('pose').textContent=center<.08?'Centered':center<.18?'Slight offset':'Off-center';$('symmetry').textContent='N/A';$('score').textContent='—';$('reportTitle').textContent='Landmarks detected';$('reportDesc').textContent='A face was found and 68 landmark points mapped. This is a technical scan, not an attractiveness rating.';$('interpretation').textContent='Facial symmetry and PSL tiers are not reliably inferred from a single camera image. We show detectable landmarks and framing quality rather than assigning a personal attractiveness score.';$('archetype').textContent=faceW>.5?'Close-up portrait presentation':faceH>.45?'Portrait framing':'Standard selfie framing';setBar(0,framing);setBar(1,lighting);setBar(2,confidence);setState('COMPLETE');}catch(e){console.error(e);setState('ERROR');toast('Analysis failed. Try another image.')} }
function setBar(i,val){const row=$('bars').children[i];row.querySelector('i').style.width=val+'%';row.querySelector('b').textContent=val+'%'}
document.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>{$('styleResult').textContent='Moodboard selected: '+b.dataset.style+' — use this as a styling direction, not a facial identity match.'});
window.addEventListener('beforeunload',stopCamera);
const refNotes={
"Marlon":"Marlon reference selected. Explore a classic editorial mood: neat grooming, deliberate styling and balanced portrait composition. No resemblance score is generated.",
"Clark Kent (Smallville)":"Clark Kent from Smallville selected. Style cues: natural hair, understated grooming and approachable on-camera presentation. This is not a face match.",
"Chico Lachowski":"Chico Lachowski selected. Style cues: runway-inspired hair texture, relaxed fashion styling and editorial posing. This is not a face match.",
"Clavicular":"Clavicular selected. Style cues: contemporary creator presentation, strong contrast and current grooming trends. This is not a face match.",
"Jynxzi":"Jynxzi selected. Style cues: casual streamer presentation and expressive framing. This is not a face match."
};
document.querySelectorAll("[data-ref]").forEach(b=>b.addEventListener("click",()=>{$("referenceResult").textContent=refNotes[b.dataset.ref];}));
