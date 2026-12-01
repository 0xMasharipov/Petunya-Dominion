const screens=['welcome','location','installing','finish'];let screen='welcome';
const next=document.querySelector('#next'),back=document.querySelector('#back'),status=document.querySelector('.preview-status'),slider=document.querySelector('#preview-progress');
function progress(){
 const value=Number(slider.value);document.querySelector('#percent').textContent=value+'%';document.querySelector('#progress-fill').style.width=value+'%';document.querySelector('.progress').setAttribute('aria-valuenow',value);
 document.querySelector('#install-stage').textContent=value===100?'Your voyage is prepared':value<34?'Preparing the game files':value<75?'Preparing game artwork':'Creating shortcuts';
 if(screen==='installing')next.disabled=value<100;
}
function show(value,focus=true){
 screen=value;const index=screens.indexOf(screen);for(const pane of document.querySelectorAll('[data-pane]'))pane.hidden=pane.dataset.pane!==screen;
 for(const button of document.querySelectorAll('[data-screen]'))button.setAttribute('aria-pressed',String(button.dataset.screen===screen));
 for(const item of document.querySelectorAll('[data-journey]')){const i=screens.indexOf(item.dataset.journey);item.classList.toggle('active',i===index);item.classList.toggle('done',i<index);if(i===index)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current')}
 back.hidden=index===0||index===3;next.disabled=false;next.innerHTML=({welcome:'Continue <span aria-hidden="true">→</span>',location:'Install <span aria-hidden="true">→</span>',installing:'Continue <span aria-hidden="true">→</span>',finish:'Finish <span aria-hidden="true">→</span>'})[screen];document.querySelector('#preview-progress-control').hidden=screen!=='installing';progress();
 if(focus)document.querySelector(`[data-pane="${screen}"] h2`).focus({preventScroll:true});
}
for(const button of document.querySelectorAll('[data-screen]'))button.addEventListener('click',()=>{show(button.dataset.screen);status.textContent=screen==='installing'?'Move the preview progress slider to inspect the installation state.':'Design preview: no files are installed or launched.'});
next.addEventListener('click',()=>{if(screen==='finish'){status.textContent=document.querySelector('#launch-game').checked?'Preview complete. Game launch will be connected when the desktop app is packaged.':'Preview complete. No files were changed.';return}show(screens[screens.indexOf(screen)+1]);status.textContent=screen==='installing'?'Move the preview progress slider to 100% to continue.':'Design preview: no files are installed or launched.'});
back.addEventListener('click',()=>show(screens[screens.indexOf(screen)-1]));document.querySelector('#cancel').addEventListener('click',()=>{show('welcome');status.textContent='Preview reset. No files were changed.'});slider.addEventListener('input',progress);show('welcome',false);
