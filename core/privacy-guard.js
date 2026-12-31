export const PRIVACY_POLICY=Object.freeze({localProcessing:true,uploadsToExamGati:false,analytics:false});
export function assertLocalFile(file){
 if(!(file instanceof File||file instanceof Blob))throw new TypeError("A local file is required.");
 return file;
}