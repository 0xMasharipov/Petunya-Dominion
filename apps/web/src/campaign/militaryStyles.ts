export interface MilitaryStyle{hat:'tricorn'|'shako'|'kepi'|'hood'|'helmet'|'cap';weapon:'musket'|'rifle'|'carbine'|'sabre'|'tools'|'ramrod';coat?:string;straps:string;backpack:boolean;mounted:boolean;count:number;spacing:number;plume?:boolean}
export const MILITARY_STYLES:Record<string,MilitaryStyle>={
 militia:{hat:'tricorn',weapon:'musket',straps:'#bba888',backpack:false,mounted:false,count:8,spacing:.44},
 line_infantry:{hat:'shako',weapon:'musket',straps:'#e9dec1',backpack:true,mounted:false,count:8,spacing:.44},
 rifle_company:{hat:'kepi',weapon:'rifle',straps:'#513f31',backpack:true,mounted:false,count:8,spacing:.5},
 skirmishers:{hat:'cap',weapon:'rifle',coat:'#78866a',straps:'#765c3e',backpack:false,mounted:false,count:6,spacing:.66},
 forester_rifles:{hat:'hood',weapon:'rifle',coat:'#3c6045',straps:'#9d8051',backpack:true,mounted:false,count:6,spacing:.64},
 engineers:{hat:'cap',weapon:'tools',coat:'#a58b61',straps:'#593f2c',backpack:true,mounted:false,count:6,spacing:.5},
 dragoons:{hat:'helmet',weapon:'carbine',straps:'#decba5',backpack:false,mounted:true,count:4,spacing:.9},
 mounted_guard:{hat:'helmet',weapon:'sabre',straps:'#c6a55d',backpack:false,mounted:true,count:4,spacing:.94,plume:true},
 field_guns:{hat:'kepi',weapon:'ramrod',straps:'#9a8062',backpack:false,mounted:false,count:4,spacing:.32},
 siege_battery:{hat:'cap',weapon:'ramrod',coat:'#757b76',straps:'#9a8062',backpack:false,mounted:false,count:4,spacing:.4},
 armored_howitzer:{hat:'helmet',weapon:'ramrod',coat:'#5e6b6a',straps:'#685c4b',backpack:false,mounted:false,count:4,spacing:.45}
};
