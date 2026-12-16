import { connect } from 'cloudflare:sockets';
export const MAILBOX='info@boesarchitecten.nl';
const encode=(s:string)=>btoa(String.fromCharCode(...new TextEncoder().encode(s)));
export class MailError extends Error{}
export async function sendMail(password:string,replyTo:string,body:string,test=false){
 // Fixed server and recipient: callers cannot turn this into an open relay.
 if(!/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(replyTo)||/[\r\n]/.test(replyTo))throw new MailError('Ongeldig e-mailadres.');
 const socket=connect({hostname:'smtp.transip.email',port:465},{secureTransport:'on',allowHalfOpen:false});
 socket.closed.catch(()=>{});
 const reader=socket.readable.getReader(),writer=socket.writable.getWriter();
 let buffer='',timer:ReturnType<typeof setTimeout>|undefined;
 const decoder=new TextDecoder();
 const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{void socket.close().catch(()=>{});reject(new MailError('De mailserver reageert niet op tijd. Probeer het later opnieuw.'));},18000)});
 async function response(expected:number[]){
  let total=0;
  while(true){
   while(!buffer.includes('\n')){const {value,done}=await reader.read();if(done)throw new MailError('De verbinding met de mailserver is verbroken.');buffer+=decoder.decode(value,{stream:true});if(buffer.length>16384)throw new MailError('Ongeldig antwoord van de mailserver.');}
   const end=buffer.indexOf('\n'),line=buffer.slice(0,end).replace(/\r$/,'');buffer=buffer.slice(end+1);
   if(++total>100||!/^\d{3}[ -]/.test(line))throw new MailError('Ongeldig antwoord van de mailserver.');
   if(line[3]==='-')continue;
   const code=Number(line.slice(0,3));
   if(!expected.includes(code))throw new MailError(code===535?'TransIP accepteert het mailboxwachtwoord niet. Controleer het wachtwoord.':'TransIP heeft het bericht niet geaccepteerd. Probeer het later opnieuw.');
   return;
  }
 }
 async function command(s:string,codes:number[]){await writer.write(new TextEncoder().encode(s+'\r\n'));await response(codes)}
 async function run(){
  await socket.opened;await response([220]);
  await command('EHLO boesarchitecten.nl',[250]);
  await command('AUTH LOGIN',[334]);await command(encode(MAILBOX),[334]);await command(encode(password),[235]);
  await command('MAIL FROM:<'+MAILBOX+'>',[250]);await command('RCPT TO:<'+MAILBOX+'>',[250,251]);await command('DATA',[354]);
  const encoded=encode(body.replace(/\r?\n/g,'\r\n')).match(/.{1,76}/g)?.join('\r\n')||'';
  const data=['From: Boes Architecten <'+MAILBOX+'>','To: '+MAILBOX,'Reply-To: '+replyTo,'Subject: '+(test?'Testbericht contactformulier':'Nieuw bericht via de website'),'Date: '+new Date().toUTCString(),'Message-ID: <'+crypto.randomUUID()+'@boesarchitecten.nl>','MIME-Version: 1.0','Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',encoded].join('\r\n');
  await command(data+'\r\n.',[250]);
  // Acceptance after DATA is the success boundary; a lost QUIT must not invite duplicate sends.
 }
 try{await Promise.race([run(),timeout])}catch(e){if(e instanceof MailError)throw e;throw new MailError('Verbinding met TransIP is niet gelukt. Probeer het later opnieuw.')}finally{clearTimeout(timer);void socket.close().catch(()=>{})}
}
