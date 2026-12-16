export const sent:string[]=[];
export let rejectAuth=false;
export function setRejectAuth(v:boolean){rejectAuth=v}
export function connect(address:unknown,options:unknown){
 if(JSON.stringify(address)!==JSON.stringify({hostname:'smtp.transip.email',port:465})||(options as any).secureTransport!=='on')throw new Error('Insecure transport');
 let controller:ReadableStreamDefaultController<Uint8Array>,step=0;
 const push=(s:string)=>controller.enqueue(new TextEncoder().encode(s));
 const readable=new ReadableStream<Uint8Array>({start(c){controller=c;push('220 ready\r\n')}});
 const writable=new WritableStream<Uint8Array>({write(bytes){sent.push(new TextDecoder().decode(bytes));const replies=['250-mail\r\n250 AUTH LOGIN\r\n','334 user\r\n','334 pass\r\n',rejectAuth?'535 denied\r\n':'235 ok\r\n','250 sender\r\n','250 recipient\r\n','354 data\r\n','250 accepted\r\n'];push(replies[step++])}});
 return {readable,writable,opened:Promise.resolve(),closed:Promise.resolve(),close:async()=>{controller.close()}};
}
