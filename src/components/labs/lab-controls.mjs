// Pure, deterministic teaching models. Bar values are percentages of the scale in each lab.
const range=(name,label,value,min,max,step=1)=>({name,label,value,min,max,step});
const flag=(name,label,value=false)=>({name,label,value});
const choice=(name,label,options)=>({name,label,options,value:0});
const row=(label,text,level,tone='mint')=>({label,text,level,tone});
const stat=(label,value)=>({label,value});
const fmt=n=>n.toLocaleString('en-US');
const blue='blue',gold='gold',red='red';
export {range,flag,choice,row,stat,fmt,blue,gold,red};
