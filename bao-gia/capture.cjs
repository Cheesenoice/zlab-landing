const {chromium}=require(process.env.RUNTIME_MODULES+'/playwright');
(async()=>{
const browser=await chromium.launch({headless:true,channel:"msedge"});
const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1.5});
await page.goto('http://127.0.0.1:3000/learning-demo.html');
await page.screenshot({path:'bao-gia/anh-demo/01-hoc-vien.png'});
await page.locator('[data-action="role"][data-value="teacher"]').click();
await page.locator('[data-action="nav"][data-value="attendance"]').click();
await page.screenshot({path:'bao-gia/anh-demo/02-diem-danh.png'});
await page.locator('[data-action="nav"][data-value="library"]').click();
await page.screenshot({path:'bao-gia/anh-demo/03-kho-de.png'});
await page.locator('[data-action="nav"][data-value="studio"]').click();
await page.screenshot({path:'bao-gia/anh-demo/04-soan-de.png'});
await page.locator('[data-action="nav"][data-value="report"]').click();
await page.screenshot({path:'bao-gia/anh-demo/05-bao-cao.png'});
await page.locator('[data-action="role"][data-value="admin"]').click();
await page.locator('[data-action="nav"][data-value="classes"]').click();
await page.screenshot({path:'bao-gia/anh-demo/06-quan-ly-lop.png'});
await browser.close();
})();

