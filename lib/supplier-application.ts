import { supplierBusinessTypes, type SupplierApplication } from "./commerce";
import { CommerceError } from "./commerce-store";

export function validateSupplierApplication(value:unknown):SupplierApplication{
  if(!value||typeof value!=="object"||Array.isArray(value))throw new CommerceError("입점 신청 내용을 확인해주세요.");
  const input=value as Record<string,unknown>;
  const field=(key:string,label:string,max:number)=>{
    const value=input[key]??"";
    if(typeof value!=="string"||value.trim().length>max)throw new CommerceError(`${label} 입력 내용을 확인해주세요. (최대 ${max}자)`);
    return value.trim();
  };
  const businessType=field("businessType","업체 유형",30);
  if(businessType&&!Object.hasOwn(supplierBusinessTypes,businessType))throw new CommerceError("업체 유형을 선택해주세요.");
  const phone=field("phone","연락처",30),tel=field("tel","전화번호",30),fax=field("fax","팩스",30),businessNumber=field("businessNumber","사업자등록번호",12);
  const orderEmail=field("orderEmail","발주 이메일",254).toLowerCase(),settlementEmail=field("settlementEmail","정산 이메일",254).toLowerCase();
  if(phone&&(!/^[\d+() -]+$/.test(phone)||phone.replace(/\D/g,"").length<7))throw new CommerceError("휴대폰 번호는 숫자와 하이픈으로 입력해주세요.");
  if(tel&&(!/^[\d+() -]+$/.test(tel)||tel.replace(/\D/g,"").length<7))throw new CommerceError("전화번호는 숫자와 하이픈으로 입력해주세요.");
  if(fax&&(!/^[\d+() -]+$/.test(fax)||fax.replace(/\D/g,"").length<7))throw new CommerceError("팩스 번호는 숫자와 하이픈으로 입력해주세요.");
  if(businessNumber&&!/^\d{3}-?\d{2}-?\d{5}$/.test(businessNumber))throw new CommerceError("사업자등록번호는 숫자 10자리로 입력해주세요.");
  if(orderEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(orderEmail))throw new CommerceError("발주 이메일 형식을 확인해주세요.");
  if(settlementEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settlementEmail))throw new CommerceError("정산 이메일 형식을 확인해주세요.");
  const openingDate=field("openingDate","개업일자",20);
  const zipCode=field("zipCode","우편번호",10);
  const detailAddress=field("detailAddress","상세주소",200);
  const referralCode=field("referralCode","추천 코드",40);
  const referralSource=field("referralSource","유입 경로",40);
  const businessVerified=input.businessVerified===true||input.businessVerified==="true";
  const marketingAgreed=input.marketingAgreed===true||input.marketingAgreed==="true";
  return {businessType:businessType as SupplierApplication["businessType"],representative:field("representative","대표자명",60),phone,address:field("address","주소",300),businessNumber,mainProducts:field("mainProducts","주요 취급 과일",300),introduction:field("introduction","농가·업체 소개",2000),brandName:field("brandName","브랜드명",60),businessCategory:field("businessCategory","업태/종목",100),tel,fax,orderEmail,settlementEmail,openingDate,zipCode,detailAddress,businessVerified,referralCode,referralSource,marketingAgreed};
}
