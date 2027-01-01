// Проверка картинки нейросетью MobileNet (ImageNet): правда ли на ней свинка
import * as tf from '@tensorflow/tfjs-core';
import {loadGraphModel} from '@tensorflow/tfjs-converter';
import '@tensorflow/tfjs-backend-wasm';
import jpeg from 'jpeg-js';
const MODEL='https://storage.googleapis.com/tfjs-models/savedmodel/mobilenet_v2_1.0_224/model.json';
let model;
export async function loadModel(){if(!model){await tf.setBackend('wasm');await tf.ready();model=await loadGraphModel(MODEL)}return model}
// Вероятность классов 341 (hog) и 342 (wild boar). aspect вырезает середину кадра нужной пропорции
export function pigScore(buf,aspect){const im=jpeg.decode(buf,{useTArray:true,formatAsRGBA:false,maxMemoryUsageInMB:512});
 return tf.tidy(()=>{let t=tf.tensor3d(im.data,[im.height,im.width,3],'int32');
  if(aspect){const w=Math.min(im.width,Math.round(im.height*aspect));t=tf.slice(t,[0,(im.width-w)>>1,0],[im.height,w,3])}
  const x=tf.expandDims(tf.sub(tf.div(tf.image.resizeBilinear(tf.cast(t,'float32'),[224,224]),127.5),1));
  const o=model.predict(x),p=tf.softmax(o.shape[1]===1001?tf.slice(o,[0,1],[-1,1000]):o).dataSync();return p[341]+p[342]})}
