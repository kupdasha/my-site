// Вырезает предметы с фона средствами самой macOS (Vision, как «выделить объект» в Просмотре):
// ничего не скачивается и никуда не отправляется. Нужен для рук зала в кейсе «интерактивные презентации»,
// когда картинка пришла без прозрачности.
//   swiftc -O исходники/poll2-crowd-cut.swift -o <папка>/cut && <папка>/cut вход.png выход.png
import Foundation
import Vision
import CoreImage
import AppKit

let a = CommandLine.arguments
guard a.count == 3, let src = CIImage(contentsOf: URL(fileURLWithPath: a[1])) else { fputs("нужно: cut вход выход\n", stderr); exit(2) }
let handler = VNImageRequestHandler(ciImage: src, options: [:])
let req = VNGenerateForegroundInstanceMaskRequest()
do {
  try handler.perform([req])
  guard let obs = req.results?.first else { fputs("предметы не найдены\n", stderr); exit(3) }
  let buf = try obs.generateMaskedImage(ofInstances: obs.allInstances, from: handler, croppedToInstancesExtent: false)
  let out = CIImage(cvPixelBuffer: buf)
  let ctx = CIContext()
  guard let cs = CGColorSpace(name: CGColorSpace.sRGB), let png = ctx.pngRepresentation(of: out, format: .RGBA8, colorSpace: cs) else { exit(4) }
  try png.write(to: URL(fileURLWithPath: a[2]))
  print("предметов: \(obs.allInstances.count)")
} catch { fputs("ошибка: \(error)\n", stderr); exit(1) }
