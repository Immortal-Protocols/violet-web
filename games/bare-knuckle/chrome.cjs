const pp=require('puppeteer-core')
async function start(w=800,h=982,d=1){
 const browser=await pp.launch({headless:true,executablePath:process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--no-first-run','--disable-component-update','--disable-extensions','--enable-unsafe-swiftshader','--allow-file-access-from-files'],defaultViewport:{width:w,height:h,deviceScaleFactor:d}})
 const page=await browser.newPage()
 page.on('pageerror',e=>console.log('ERROR',e.stack));page.on('console',m=>console.log(m.text().slice(0,300)))
 return {page,browser}
}
module.exports={start}
