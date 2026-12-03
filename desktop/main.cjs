const { app, BrowserWindow } = require('electron');
const path = require('node:path');
function createWindow(){
 const win=new BrowserWindow({width:1280,height:800,minWidth:900,minHeight:600,backgroundColor:'#07190e',autoHideMenuBar:true,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});
 win.loadFile(path.join(__dirname,'..','index.html'));
}
app.whenReady().then(()=>{createWindow();app.on('activate',()=>{if(BrowserWindow.getAllWindows().length===0)createWindow();});});
app.on('window-all-closed',()=>{if(process.platform!=='darwin')app.quit();});
