const {chromium}=require(process.env.RUNTIME_MODULES+'/playwright');
(async()=>{const b=await chromium.launch({headless:true,channel:'msedge'});const p=await b.newPage();await p.goto('file:///'+process.cwd().replaceAll('\\','/')+'/bao-gia/Bao-gia-website-ZLAB.html');await p.pdf({path:'bao-gia/Bao-gia-website-ZLAB.pdf',printBackground:true,preferCSSPageSize:true});await b.close()})();
