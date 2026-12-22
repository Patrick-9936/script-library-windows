import {validate} from './validate.js';
self.onmessage=async event=>{
  const data=event.data;
  if(data&&typeof data==='object'&&typeof data.source==='string'){
    self.postMessage({id:data.id,result:await validate(data.source)});
  }else{
    self.postMessage(await validate(data));
  }
};
