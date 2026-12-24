import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Upload, Play, Pause, Download, Trash2, Plus, Film, Image as ImageIcon, Clock3, ChevronUp, ChevronDown, Sparkles } from 'lucide-react'
import './style.css'

function App() {
  const [scenes, setScenes] = useState([])
  const [active, setActive] = useState(0)
  const [duration, setDuration] = useState(3)
  const [transition, setTransition] = useState(0.7)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState(false)
  const canvasRef = useRef(null)
  const timerRef = useRef(null)
  const urls = useMemo(() => scenes.map(s => s.url), [scenes])

  useEffect(() => () => { scenes.forEach(s => URL.revokeObjectURL(s.url)); clearInterval(timerRef.current) }, [])
  const addFiles = (list) => {
    const imgs = [...list].filter(f => f.type.startsWith('image/'))
    setScenes(old => [...old, ...imgs.map(file => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file), name: file.name, duration }))])
  }
  const remove = (id) => { setScenes(old => { const item = old.find(s => s.id === id); if (item) URL.revokeObjectURL(item.url); return old.filter(s => s.id !== id) }); setActive(0) }
  const move = (i, d) => setScenes(old => { const next=[...old], j=i+d; if(j<0||j>=next.length)return old; [next[i],next[j]]=[next[j],next[i]]; return next })
  const patch = (id, key, value) => setScenes(old => old.map(s => s.id===id ? {...s,[key]:value} : s))
  const total = scenes.reduce((n,s)=>n+s.duration,0) + Math.max(0,scenes.length-1)*transition
  const drawImage = async (ctx, scene, alpha=1) => new Promise(resolve => { const img=new Image(); img.onload=()=>{ctx.save();ctx.globalAlpha=alpha;const c=ctx.canvas,scale=Math.max(c.width/img.width,c.height/img.height),w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h);ctx.restore();resolve()};img.onerror=resolve;img.src=scene.url })
  const renderAt = async (seconds) => {
    const canvas=canvasRef.current,ctx=canvas?.getContext('2d'); if(!ctx||!scenes.length)return
    ctx.fillStyle='#090910';ctx.fillRect(0,0,canvas.width,canvas.height)
    let t=seconds
    for(let i=0;i<scenes.length;i++){
      const s=scenes[i],start=scenes.slice(0,i).reduce((n,x)=>n+x.duration+transition,0),end=start+s.duration
      if(t>=start&&t<=end){const fadeIn=i===0?1:Math.min(1,(t-start)/transition);const fadeOut=i===scenes.length-1?1:Math.min(1,(end-t)/transition);await drawImage(ctx,s,Math.min(fadeIn,fadeOut));return}
    }
    if(seconds>=total)await drawImage(ctx,scenes[scenes.length-1])
  }
  useEffect(()=>{if(!playing)renderAt(scenes.slice(0,active).reduce((n,s)=>n+s.duration+transition,0))},[active,scenes,transition,playing])
  const startPreview = () => {
    if(!scenes.length)return
    if(playing){setPlaying(false);clearInterval(timerRef.current);return}
    setPlaying(true);let t=progress
    timerRef.current=setInterval(async()=>{t+=0.05;if(t>=total){t=0;setPlaying(false);clearInterval(timerRef.current)}setProgress(t);await renderAt(t);let idx=0,acc=0;for(let i=0;i<scenes.length;i++){if(t>=acc)idx=i;acc+=scenes[i].duration+transition}setActive(idx)},50)
  }
  const exportVideo = async () => {
    if(!scenes.length||busy)return
    const canvas=canvasRef.current,stream=canvas.captureStream(30),chunks=[]
    const mime=MediaRecorder.isTypeSupported('video/webm;codecs=vp9')?'video/webm;codecs=vp9':'video/webm'
    const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:6000000})
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    recorder.onstop=()=>{const blob=new Blob(chunks,{type:'video/webm'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ghosting-mv.webm';a.click();URL.revokeObjectURL(url);stream.getTracks().forEach(t=>t.stop());setBusy(false);setProgress(0)}
    setBusy(true);setPlaying(false);clearInterval(timerRef.current);recorder.start(250)
    const fps=30,step=1/fps,frames=Math.ceil(total*fps)
    for(let f=0;f<frames;f++){await renderAt(f*step);await new Promise(r=>setTimeout(r,1000/fps));setProgress(f/fps)}
    recorder.stop()
  }
  return <div className="app">
    <header><div className="brand"><div className="brandIcon">G</div><div><b>GHOSTING</b><span>PHOTO TO VIDEO STUDIO</span></div></div><div className="topTag"><span className="dot"/> LOCAL PROJECT · MVP</div></header>
    <main>
      <section className="intro"><div><div className="eyebrow"><Sparkles size={14}/> CREATIVE WORKSPACE</div><h1>Turn your photos<br/><em>into a music video.</em></h1><p>เรียงภาพ ใส่จังหวะการเปลี่ยนฉาก แล้วส่งออกเป็นวิดีโอได้ในเบราว์เซอร์</p></div><div className="introMark"><Film size={46}/><span>MV / 01</span></div></section>
      <div className="workspace">
        <section className="previewPanel panel"><div className="panelHead"><div><span className="sectionNo">01 / PREVIEW</span><h2>Video monitor</h2></div><span className="aspect">16:9 · 1080p</span></div>
          <div className="monitor">{scenes.length?<canvas ref={canvasRef} width="1280" height="720"/>:<div className="emptyPreview"><ImageIcon size={42}/><b>Your story starts here</b><span>เพิ่มภาพเพื่อเริ่มสร้าง MV</span></div>}</div>
          <div className="transport"><button className="playBtn" onClick={startPreview} disabled={!scenes.length}>{playing?<Pause size={17}/>:<Play size={17} fill="currentColor"/>}{playing?'Pause':'Preview'}</button><div className="progressWrap"><div className="progressMeta"><span>{new Date(progress*1000).toISOString().slice(14,19)}</span><span>{new Date(total*1000).toISOString().slice(14,19)}</span></div><div className="track"><i style={{width:total?Math.min(100,progress/total*100)+'%':'0%'}}/></div></div><button className="iconBtn" onClick={()=>{setProgress(0);setActive(0);setPlaying(false);clearInterval(timerRef.current)}} title="Reset preview"><Trash2 size={17}/></button></div>
        </section>
        <aside className="settings panel"><div className="panelHead"><div><span className="sectionNo">02 / SETTINGS</span><h2>Scene controls</h2></div></div>
          <label className="fieldLabel">Default scene duration <b>{duration.toFixed(1)} sec</b></label><input type="range" min="1" max="10" step=".5" value={duration} onChange={e=>setDuration(+e.target.value)}/>
          <label className="fieldLabel">Cross-fade transition <b>{transition.toFixed(1)} sec</b></label><input type="range" min="0" max="2" step=".1" value={transition} onChange={e=>setTransition(+e.target.value)}/>
          <div className="summary"><div><span>SCENES</span><b>{scenes.length}</b></div><div><span>EST. LENGTH</span><b>{total.toFixed(1)}s</b></div></div>
          <button className="exportBtn" disabled={!scenes.length||busy} onClick={exportVideo}>{busy?<><span className="spinner"/> Rendering…</>:<><Download size={17}/> Export video</>}</button>
          <p className="hint">ส่งออกเป็น WebM ผ่าน MediaRecorder ในเบราว์เซอร์</p>
        </aside>
      </div>
      <section className="timeline panel"><div className="panelHead"><div><span className="sectionNo">03 / STORYBOARD</span><h2>Scenes <small>{scenes.length} clips</small></h2></div><label className="uploadBtn"><Plus size={17}/> Add photos<input type="file" accept="image/*" multiple onChange={e=>{addFiles(e.target.files);e.target.value=''}}/></label></div>
        {!scenes.length?<label className="dropzone" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();addFiles(e.dataTransfer.files)}}><Upload size={28}/><b>Drop your images here</b><span>หรือคลิกเพื่อเลือกภาพหลายไฟล์ · JPG, PNG, WEBP</span><input type="file" accept="image/*" multiple onChange={e=>{addFiles(e.target.files);e.target.value=''}}/></label>:<div className="sceneGrid">{scenes.map((s,i)=><div key={s.id} className={'sceneCard '+(active===i?'selected':'')} onClick={()=>{setActive(i);setPlaying(false);clearInterval(timerRef.current)}}><div className="thumb"><img src={s.url}/><span className="sceneIndex">{String(i+1).padStart(2,'0')}</span><div className="sceneActions"><button onClick={e=>{e.stopPropagation();move(i,-1)}} disabled={i===0}><ChevronUp size={15}/></button><button onClick={e=>{e.stopPropagation();move(i,1)}} disabled={i===scenes.length-1}><ChevronDown size={15}/></button><button onClick={e=>{e.stopPropagation();remove(s.id)}}><Trash2 size={15}/></button></div></div><div className="sceneInfo"><span title={s.name}>{s.name}</span><label><Clock3 size={12}/><input type="number" min="1" max="30" step=".5" value={s.duration} onChange={e=>patch(s.id,'duration',Math.max(1,+e.target.value||1))}/> sec</label></div></div>)}</div>}
      </section>
    </main>
    <footer><span>GHOSTING MUSIC · MV STUDIO</span><span>FIRST BUILD · 0.1.0</span></footer>
  </div>
}
createRoot(document.getElementById('root')).render(<App />)