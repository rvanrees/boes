import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'Boes Architecten — Design for change',description:'Architectuur met ruimte voor verandering.',icons:{icon:'/favicon.svg',shortcut:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="nl"><body>{children}</body></html>}
