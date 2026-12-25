// Journey text and the four pages of the Kuih Collection Book.
// Stable IDs allow the display name or portrait to change without losing a page.
export const intro=[
 'Every morning, Kopi travels across Malaysia looking for his favourite breakfast companions.',
 'Along the way, he meets traditional kuih from different neighbourhoods, each with their own personality and story.',
 'Help Kopi bring everyone together before breakfast!'
];
export const bahulu={
 id:'bahulu',number:'001',food:'Kuih Bahulu',
 description:'A flower-shaped sponge cake with golden edges and a soft centre.',
 story:({name,city})=>'Every morning at her family’s roadside stall in '+city+', '+name+' sets out one extra stool. Today, a little cup with a folded map climbs onto it. It’s Kopi! Behind him, a whole queue of hungry kuih is waiting.',
 quote:'Jom, Kopi! Let’s find seats for everyone!'
};

export const cards=[bahulu,{
 id:'lapis',number:'002',food:'Kuih Lapis',
 description:'A soft, steamed kuih with colourful layers you can peel apart.',
 story:({name,city})=>'At a busy kopitiam in '+city+', '+name+' lines up the saucers by colour. A little voice pipes up from under the table. “Where do I sit?” Kopi peeks underneath. A whole family of tiny kuih is hiding there!',
 quote:'One layer at a time, Kopi. Let’s start with the little ones!'
},{
 id:'onde',number:'003',food:'Onde-onde',
 description:'A little pandan ball rolled in grated coconut, with a burst of gula Melaka inside.',
 story:({name,city})=>'Kopi follows a trail of coconut through a courtyard in '+city+'. At the last step, '+name+' rolls out from behind a flowerpot. He was racing to save a seat for Nenek. Now she’s here, and every stool is taken!',
 quote:'Tumpang sikit! Can we make room for Nenek?'
},{
 id:'karipap',number:'004',food:'Karipap',
 description:'A golden, crimped pastry with a savoury filling of curried potatoes.',
 story:({name,city})=>'At the pasar malam in '+city+', '+name+' taps a rhythm on an empty tin. One by one, tired stallholders pull up stools. Kopi unfolds his old map. On the back is a note from Lulu. “Save me a seat!”',
 quote:'One more stool, Kopi. Our first friend is coming!'
}];
// Derive the album from progress so old saves recover every unlocked card.
export function collectionFor(p){
 if(!p.started&&p.journey!=='meet')return [];
 return cards.filter((_,i)=>i*100<=p.cleared).map(c=>c.id);
}
