import {films,type FilmId} from '../../surprises/films';
import {illustrate} from '../../surprises/illustrate';

export function getStaticPaths(){
  return films.map(({id})=>({params:{id}}));
}
export function GET({params}:{params:{id:FilmId}}){
  return new Response(illustrate(params.id),{headers:{'Content-Type':'image/svg+xml; charset=utf-8'}});
}
