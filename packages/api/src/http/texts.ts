import { type ImageAddress, openImage } from "../modules/reader";
import { handlePrivateFile } from "./private-file";

export function handleTextImage(request: Request, address: ImageAddress) {
  return handlePrivateFile(request, {
    name: "texts.image",
    open: async (transaction, readerId) => {
      const image = await openImage(transaction, readerId, address);

      return image?.isPersonal ? { personal: image.blob } : image?.blob;
    },
    disposition: "inline",
  });
}
