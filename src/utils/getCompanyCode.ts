export const getCompanyCode = (companyId: string) => {
  //       C-0014 บริษัท ผาทอง แอซเซ็ท จำกัด  => ASSET
// C-0009 บริษัท เอกทรานสปอร์ต2016 จำกัด => AKET
// C-0016 บริษัท โมโนเซเปียน จำกัด => MONO
// C-0003 บริษัท ผาทองทุ่งสง จำกัด => PTG
// C-0005 บริษัท  ผาทอง24 จำกัด => PTG24
// C-0020 ปาล์มธารทอง => PALM
  switch (companyId) {
    case 'C-0014':
      return 'ASSET';
    case 'C-0009':
      return 'AKET';
    case 'C-0016':
      return 'MONO';
    case 'C-0003':
      return 'PTG';
    case 'C-0005':
      return 'PTG24';
    case 'C-0020':
      return 'PALM';
  }
};