const {setTimeout:pause}=require('node:timers/promises');
// Use an identifiable client and honor the Wiki's Retry-After header.
module.exports=async function get(url,options){
  if(new URL(url).origin!=='https://slaythespire.wiki.gg')throw Error('Unexpected Wiki host');
  for(let attempt=0;;attempt++){
    let response;
    try{
      response=await fetch(url,{...options,headers:{'User-Agent':'STS2-Notes-Sync/1.0 (personal offline reference; Node.js)'},signal:AbortSignal.timeout(40000),redirect:'error'});
      if(response.ok)return response;
      if(response.status!==429&&response.status<500)throw Error('HTTP '+response.status+' '+url);
    }catch(error){
      if(attempt>=2||response)throw error;
    }
    if(attempt>=4)throw Error('Cannot download '+url);
    const seconds=Number(response?.headers.get('retry-after'))||10*(attempt+1);
    console.log('HTTP '+response?.status+' waiting '+seconds+'s');
    await pause(1000*seconds);
  }
};
