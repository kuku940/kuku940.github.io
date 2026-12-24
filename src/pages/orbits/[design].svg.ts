import {posters} from '../../components/posters';

export function getStaticPaths(){
  return Object.entries(posters).map(([design,art])=>({params:{design},props:{art}}));
}

export function GET({props}:{props:{art:string}}){
  return new Response(props.art,{headers:{'Content-Type':'image/svg+xml; charset=utf-8'}});
}
