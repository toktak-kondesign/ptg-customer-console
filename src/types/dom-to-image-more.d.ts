// types/dom-to-image-more.d.ts
declare module 'dom-to-image-more' {
    export interface DomToImageOptions {
        width?: number;
        height?: number;
        style?: Record<string, any>;
        filter?: (node: HTMLElement) => boolean;
        bgcolor?: string;
        quality?: number;
        imagePlaceholder?: string;
        cacheBust?: boolean;
        pixelRatio?: number;
    }

    const domToImage: {
        toPng(node: HTMLElement, opts?: DomToImageOptions): Promise<string>;
        toJpeg(node: HTMLElement, opts?: DomToImageOptions): Promise<string>;
        toBlob(node: HTMLElement, opts?: DomToImageOptions): Promise<Blob>;
        toSvg(node: HTMLElement, opts?: DomToImageOptions): Promise<string>;
        toPixelData(node: HTMLElement, opts?: DomToImageOptions): Promise<Uint8Array>;
    };

    export default domToImage;
}