/* ASTRA:INK 共用立繪渲染定位機制
   規則: 地面透視定位(非對話框上緣)、身高差保留、對話框前景遮下半身、
   全身素材依場景全身/中景/半身/近景、不懸空不拉伸、只用蓮 cutouts/訓練圖 */
const STANDEE = {
  heights:{shenluheng:187,lujin:184,baiyuche:183,xiayaoan:176},
  names:{lujin:'陸燼',baiyuche:'白予澈',xiayaoan:'夏曜安',shenluheng:'沈律衡'},
  src:(id,outfit)=>outfit==='stage'&&id==='shenluheng'?'assets/standee/shenluheng-stage-cutout-right.png':`assets/standee/${id}-${outfit==='stage'?'stage-cutout':outfit}.png`,
  // 站位模板: x=中心%, depth=前後景縮放, dim=非發言者降亮
  layouts:{
    1:[{x:50,depth:1}],
    2:[{x:30,depth:1},{x:71,depth:.97}],
    3:[{x:22,depth:.94},{x:50,depth:1},{x:78,depth:.94}],
    4:[{x:16,depth:.92},{x:39,depth:1},{x:62,depth:1},{x:85,depth:.92}]
  },
  /* scene: {bg, floor:腳底距容器底%(地面基準), scale:沈187基準高%容器高,
             outfit, cast:[id...], speaker, shot:'full|mid|half|close'} */
  render(el,scene){
    const layout=this.layouts[scene.cast.length];
    const shotMul={full:1,mid:1.18,half:1.45,close:1.9}[scene.shot||'full'];
    el.innerHTML=`<img class="bg" src="assets/${scene.bg}">
      <div class="shade"></div>
      ${scene.cast.map((id,i)=>{
        const h=scene.scale*shotMul*(this.heights[id]/187)*layout[i].depth;
        const dim=scene.speaker&&scene.speaker!==id?' dim':'';
        return `<div class="actor${dim}" style="left:${layout[i].x}%;bottom:${scene.floor}%;height:${h}%">
          <div class="shadow"></div><img src="${this.src(id,scene.outfit)}" alt="${this.names[id]}"></div>`}).join('')}`;
  }
};
