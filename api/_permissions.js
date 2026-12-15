export const PERMISSIONS=Object.freeze({
 voice:"Sprachkanäle",insights:"Übersicht",settings:"Einstellungen",soundboard:"Soundboard ansehen",play_sound:"Sounds abspielen",move:"Mitglieder verschieben",mute:"Server-Mute",deafen:"Server-Deafen",disconnect:"Mitglieder trennen",channel_limit:"Nutzerlimit ändern",channel_status:"Kanalstatus ändern",create_channel:"Sprachkanäle erstellen",status_icons:"Audio-Status sehen",talk_times:"Talkzeiten sehen",channel_status_view:"Kanalstatus sehen"
});
export const ACTION_PERMISSION=Object.freeze({move:"move",mute:"mute",unmute:"mute",deafen:"deafen",undeafen:"deafen",disconnect:"disconnect",set_limit:"channel_limit",set_status:"channel_status",clear_status:"channel_status",create_channel:"create_channel",play_sound:"play_sound"});
export const ALL_PERMISSIONS=Object.freeze(Object.fromEntries(Object.keys(PERMISSIONS).map(k=>[k,true])));
export function normalizePermissions(input){
 const p=Object.fromEntries(Object.keys(PERMISSIONS).map(k=>[k,input?.[k]===true]));
 if(!p.voice){for(const k of ["soundboard","play_sound","move","mute","deafen","disconnect","channel_limit","channel_status","create_channel"])p[k]=false;}
 if(!p.soundboard)p.play_sound=false;
 return p;
}
export function can(p,method,view,action){
 if(method==="GET")return view==="sources"||view==="sounds"?!!(p.voice&&p.soundboard):!view&&!!(p.voice||p.insights);
 if(method!=="POST"||!p.voice)return false;
 const k=Object.hasOwn(ACTION_PERMISSION,action)?ACTION_PERMISSION[action]:null;
 return !!(k&&p[k]&&(k!=="play_sound"||p.soundboard));
}
export function filterSnapshot(value,p){
 if(!Array.isArray(value?.channels))return value;
 return {...value,channels:value.channels.map(c=>{
  const out={...c,members:c.members.map(m=>{
   const user={...m};
   if(!p.status_icons){for(const k of ["muted","deafened","self_muted","self_deafened"])delete user[k];if(!p.mute)delete user.server_muted;if(!p.deafen)delete user.server_deafened;}
   if(!p.talk_times){delete user.joined_at_ms;delete user.duration_source;}
   return user;
  })};
  if(!p.channel_status_view){delete out.status;out.status_known=true;}
  return out;
 })};
}
