const apkURL=document.getElementById('apk').href
const statusLine=document.getElementById('copyNote')
const share=document.getElementById('share')
if(navigator.share){
  share.hidden=false
  share.onclick=async()=>{
    try{await navigator.share({title:'ВасятТокины для Android',url:apkURL})}
    catch(e){if(e.name!=='AbortError')statusLine.textContent=apkURL}
  }
}
document.getElementById('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(apkURL)
    statusLine.textContent='Прямая ссылка на APK скопирована'
  }catch{statusLine.textContent=apkURL}
}
