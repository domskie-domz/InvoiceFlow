import test from "node:test";
import assert from "node:assert/strict";
import { invoiceTotals, paidFor, effectiveStatus } from "../src/lib/types.ts";
const item=(quantity:number,unitPrice:number,discount=0,taxRate=0)=>({id:"i",name:"Work",description:"",quantity,unitPrice,discount,taxRate});
test("totals apply discount before tax and round to cents",()=>{
  assert.deepEqual(invoiceTotals({items:[item(3,33.333,10,12)]}),{subtotal:100,discount:10,tax:10.8,total:100.8});
});
test("empty invoice totals zero",()=>assert.equal(invoiceTotals({items:[]}).total,0));
test("paidFor sums only matching invoice",()=>{
  const p=(invoiceId:string,amount:number)=>({id:invoiceId+amount,ownerId:"u",invoiceId,amount,date:"2027-01-01",method:"Cash" as const,reference:"",notes:"",verified:false,createdAt:""});
  assert.equal(paidFor([p("a",10.1),p("b",99),p("a",0.2)],"a"),10.3);
});
test("fully paid invoice reports paid even if past due",()=>{
  const inv={id:"a",ownerId:"u",clientId:"c",number:"INV-1",issueDate:"2020-01-01",dueDate:"2020-01-02",currency:"USD",paymentTerms:"",status:"sent" as const,items:[item(1,50)],notes:"",template:"modern" as const,createdAt:"",updatedAt:""};
  const pay=[{id:"p",ownerId:"u",invoiceId:"a",amount:50,date:"2020-01-03",method:"Cash" as const,reference:"",notes:"",verified:false,createdAt:""}];
  assert.equal(effectiveStatus(inv,pay),"paid");
});
