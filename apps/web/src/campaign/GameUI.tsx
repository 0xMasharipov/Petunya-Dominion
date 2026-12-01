import type {ButtonHTMLAttributes,ReactNode} from 'react';
import {CircleNotch,LockKey} from '@phosphor-icons/react';
import './dominion.css';
import {GAME_ICON} from './branding';
export const DOMINION_ASSETS={icon:GAME_ICON,wordmark:'/assets/dominion/wordmark.png',seal:'/assets/dominion/seal.png',harbor:'/assets/dominion/harbor-1920.webp',manifest:'/assets/dominion/manifest.json'} as const;
export interface GameButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>{variant?:'primary'|'secondary'|'compact'|'icon'|'danger';icon?:ReactNode;selected?:boolean;loading?:boolean;locked?:boolean;fullWidth?:boolean}
export function GameButton({variant='secondary',icon,selected,loading=false,locked=false,fullWidth=false,disabled,children,className='',type='button',...props}:GameButtonProps){
 return <button {...props} type={type} className={`pd-button pd-button-${variant} ${selected?'is-selected':''} ${fullWidth?'pd-full':''} ${className}`} disabled={disabled||loading||locked} aria-busy={loading||undefined} aria-pressed={selected}>
  <span className="pd-button-shadow" aria-hidden="true"/><span className="pd-button-surface" aria-hidden="true"/><span className="pd-button-frame" aria-hidden="true"/><span className="pd-button-light" aria-hidden="true"/>
  <span className="pd-button-content">{loading?<CircleNotch className="pd-spinner" aria-hidden="true"/>:locked?<LockKey aria-hidden="true"/>:icon}<span>{children}</span></span>
 </button>;
}
export function GamePanel({children,className=''}:{children:ReactNode;className?:string}){return <section className={`pd-window ${className}`}><span className="pd-window-edge" aria-hidden="true"/>{children}</section>}
export function DominionBrand(){return <div className="pd-brand"><img className="pd-seal" src={DOMINION_ASSETS.icon} width={150} height={80} alt=""/><h1><img src={DOMINION_ASSETS.wordmark} width={600} height={180} alt="Petunya Dominion"/></h1></div>}
export function UIShowcase(){return <GamePanel><h2>Dominion UI workshop</h2><div className="pd-showcase">{(['primary','secondary','compact','icon','danger'] as const).map(variant=><div key={variant}><h3>{variant}</h3><GameButton variant={variant}>New campaign</GameButton><GameButton variant={variant} selected>Selected</GameButton><GameButton variant={variant} disabled>Disabled</GameButton><GameButton variant={variant} loading>Loading</GameButton><GameButton variant={variant} locked>Locked</GameButton></div>)}<GameButton fullWidth>Uzun çeviriler için imparatorluk kampanyasını sürdür</GameButton><label>Campaign name<input defaultValue="Petunya Dominion"/></label><label><input type="checkbox" defaultChecked/> Music enabled</label><label>Volume<input type="range"/></label><progress value={60} max={100}/><img src={DOMINION_ASSETS.seal} alt="Imperial petunia seal transparency preview" className="pd-alpha-preview"/></div></GamePanel>}
