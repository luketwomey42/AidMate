import { useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Camera,
  Upload,
  Loader2,
  FileImage,
  Check,
  X,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Info,
  Trash2,
  ClipboardCopy,
  Wand2,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { ExtractedField } from "@shared/schema";

interface UploadedDocument {
  id: string;
  name: string;
  imageData: string;
  originalImageData?: string;
  enhanced: boolean;
  status: "pending" | "processing" | "completed" | "error";
  extractedFields?: ExtractedField[];
  error?: string;
}

function enhanceImage(imageData: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(imageData);
        return;
      }

      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;

      const contrast = 1.3;
      const brightness = 10;
      const factor = (259 * (contrast * 100 + 255)) / (255 * (259 - contrast * 100));

      for (let i = 0; i < data.length; i += 4) {
        data[i] = Math.min(255, Math.max(0, factor * (data[i] - 128) + 128 + brightness));
        data[i + 1] = Math.min(255, Math.max(0, factor * (data[i + 1] - 128) + 128 + brightness));
        data[i + 2] = Math.min(255, Math.max(0, factor * (data[i + 2] - 128) + 128 + brightness));
      }

      ctx.putImageData(imgData, 0, 0);
      resolve(canvas.toDataURL("image/jpeg", 0.92));
    };
    img.src = imageData;
  });
}

interface DocumentScannerProps {
  onFieldsExtracted?: (fields: ExtractedField[]) => void;
  aiEnabled?: boolean;
}

export function DocumentScanner({ onFieldsExtracted, aiEnabled = true }: DocumentScannerProps) {
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<UploadedDocument | null>(null);
  const [selectedFields, setSelectedFields] = useState<Set<string>>(new Set());
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [showCamera, setShowCamera] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const { toast } = useToast();

  const startCamera = async () => {
    try {
      setCameraError(null);
      setCameraReady(false);
      setShowCamera(true);
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setCameraReady(true);
        };
      }
    } catch (err) {
      setShowCamera(false);
      setCameraError("Could not access camera. Please check permissions or use file upload instead.");
      toast({
        title: "Camera Access Denied",
        description: "Please allow camera access or use the upload option.",
        variant: "destructive",
      });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
    setCameraReady(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;

    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL("image/jpeg", 0.9);

    const newDoc: UploadedDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: `photo-${new Date().toISOString().split("T")[0]}.jpg`,
      imageData,
      enhanced: false,
      status: aiEnabled ? "pending" : "completed",
    };

    setDocuments((prev) => [...prev, newDoc]);
    if (aiEnabled) {
      extractDocument.mutate(newDoc);
    }
    stopCamera();
  };

  const extractDocument = useMutation({
    mutationFn: async (doc: UploadedDocument) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === doc.id ? { ...d, status: "processing" as const } : d
        )
      );

      const response = await fetch("/api/documents/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageName: doc.name,
          imageData: doc.imageData,
        }),
      });

      if (!response.ok) throw new Error("Failed to extract document");

      const data = await response.json();
      return { docId: doc.id, fields: data.extractedFields };
    },
    onSuccess: ({ docId, fields }) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId
            ? { ...d, status: "completed" as const, extractedFields: fields }
            : d
        )
      );
      if (onFieldsExtracted && fields.length > 0) {
        onFieldsExtracted(fields);
      }
      toast({
        title: "Extraction Complete",
        description: `Found ${fields.length} fields in the document.`,
      });
    },
    onError: (error, doc) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === doc.id
            ? { ...d, status: "error" as const, error: "Extraction failed" }
            : d
        )
      );
      toast({
        title: "Extraction Failed",
        description: "Could not extract information from the document.",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = useCallback(
    (files: FileList | null) => {
      if (!files) return;

      Array.from(files).forEach((file) => {
        if (!file.type.startsWith("image/")) {
          toast({
            title: "Invalid File",
            description: "Please upload an image file.",
            variant: "destructive",
          });
          return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
          const imageData = e.target?.result as string;
          const newDoc: UploadedDocument = {
            id: `doc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            name: file.name,
            imageData,
            enhanced: false,
            status: aiEnabled ? "pending" : "completed",
          };
          setDocuments((prev) => [...prev, newDoc]);
          if (aiEnabled) {
            extractDocument.mutate(newDoc);
          }
        };
        reader.readAsDataURL(file);
      });
    },
    [toast, extractDocument, aiEnabled]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      handleFileUpload(e.dataTransfer.files);
    },
    [handleFileUpload]
  );

  const handleDelete = (docId: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== docId));
    if (selectedDoc?.id === docId) {
      setSelectedDoc(null);
    }
  };

  const toggleFieldSelection = (fieldName: string) => {
    setSelectedFields((prev) => {
      const next = new Set(prev);
      if (next.has(fieldName)) {
        next.delete(fieldName);
      } else {
        next.add(fieldName);
      }
      return next;
    });
  };

  const handleEditField = (field: ExtractedField) => {
    setEditingField(field.fieldName);
    setEditValue(field.value);
  };

  const saveFieldEdit = () => {
    if (!selectedDoc || !editingField) return;

    const updatedFields = selectedDoc.extractedFields?.map((f) =>
      f.fieldName === editingField ? { ...f, value: editValue } : f
    );

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === selectedDoc.id
          ? { ...d, extractedFields: updatedFields }
          : d
      )
    );
    setSelectedDoc((prev) =>
      prev
        ? {
            ...prev,
            extractedFields: prev.extractedFields?.map((f) =>
              f.fieldName === editingField ? { ...f, value: editValue } : f
            ),
          }
        : null
    );
    
    // Notify parent of updated fields
    if (onFieldsExtracted && updatedFields) {
      onFieldsExtracted(updatedFields);
    }
    
    setEditingField(null);
    setEditValue("");
  };

  const copySelectedFields = () => {
    if (!selectedDoc?.extractedFields) return;

    const fieldsToCopy = selectedDoc.extractedFields
      .filter((f) => selectedFields.has(f.fieldName))
      .map((f) => `${f.fieldName}: ${f.value}`)
      .join("\n");

    navigator.clipboard.writeText(fieldsToCopy);
    toast({
      title: "Fields Copied",
      description: `${selectedFields.size} fields copied to clipboard.`,
    });
  };

  const [isEnhancing, setIsEnhancing] = useState(false);

  const handleEnhanceImage = async (docId: string) => {
    const doc = documents.find((d) => d.id === docId);
    if (!doc || doc.enhanced) return;

    setIsEnhancing(true);
    try {
      const enhancedData = await enhanceImage(doc.imageData);
      
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId
            ? { ...d, imageData: enhancedData, originalImageData: d.imageData, enhanced: true }
            : d
        )
      );
      
      if (selectedDoc?.id === docId) {
        setSelectedDoc((prev) =>
          prev ? { ...prev, imageData: enhancedData, originalImageData: prev.imageData, enhanced: true } : null
        );
      }

      toast({
        title: "Image Enhanced",
        description: "Contrast and brightness adjusted for better readability.",
      });
    } catch {
      toast({
        title: "Enhancement Failed",
        description: "Could not enhance the image.",
        variant: "destructive",
      });
    }
    setIsEnhancing(false);
  };

  const handleRevertImage = (docId: string) => {
    const doc = documents.find((d) => d.id === docId);
    if (!doc || !doc.originalImageData) return;

    setDocuments((prev) =>
      prev.map((d) =>
        d.id === docId
          ? { ...d, imageData: d.originalImageData!, originalImageData: undefined, enhanced: false }
          : d
      )
    );
    
    if (selectedDoc?.id === docId) {
      setSelectedDoc((prev) =>
        prev && prev.originalImageData
          ? { ...prev, imageData: prev.originalImageData, originalImageData: undefined, enhanced: false }
          : prev
      );
    }

    toast({
      title: "Image Reverted",
      description: "Restored original image.",
    });
  };

  const getConfidenceIcon = (confidence: ExtractedField["confidence"]) => {
    switch (confidence) {
      case "high":
        return <CheckCircle2 className="w-3 h-3 text-green-500" />;
      case "medium":
        return <Info className="w-3 h-3 text-blue-500" />;
      case "low":
        return <AlertCircle className="w-3 h-3 text-amber-500" />;
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-card-border shrink-0">
        <h2 className="text-sm font-medium">Document Scanner</h2>
        <p className="text-xs text-muted-foreground">Extract info from photos</p>
      </div>

      <ScrollArea className="flex-1 p-4 medical-scrollbar">
        {showCamera ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">Take Photo</h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={stopCamera}
                data-testid="button-cancel-camera"
              >
                <X className="w-4 h-4 mr-1" />
                Cancel
              </Button>
            </div>
            <div className="aspect-[4/3] bg-black rounded-lg overflow-hidden relative">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {!cameraReady && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                  <Loader2 className="w-8 h-8 animate-spin text-white" />
                </div>
              )}
            </div>
            <Button
              className="w-full"
              onClick={capturePhoto}
              disabled={!cameraReady}
              data-testid="button-capture"
            >
              {!cameraReady ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Camera className="w-4 h-4 mr-2" />
              )}
              {cameraReady ? "Capture Photo" : "Starting Camera..."}
            </Button>
          </div>
        ) : documents.length === 0 ? (
          <div
            className="border-2 border-dashed border-muted rounded-lg p-8 text-center"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            data-testid="upload-zone"
          >
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Camera className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-base font-medium mb-2">Upload Documentation</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Take a photo or upload an image
            </p>
            {cameraError && (
              <p className="text-sm text-destructive mb-4">{cameraError}</p>
            )}
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <Button
                variant="default"
                size="sm"
                onClick={startCamera}
                data-testid="button-take-photo"
              >
                <Camera className="w-4 h-4 mr-2" />
                Take Photo
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                data-testid="button-upload-file"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload File
              </Button>
            </div>
          </div>
        ) : selectedDoc ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedDoc(null)}
                data-testid="button-back-to-docs"
              >
                <X className="w-4 h-4 mr-1" />
                Back
              </Button>
              <span className="text-sm font-medium truncate flex-1">
                {selectedDoc.name}
              </span>
            </div>

            <div className="aspect-video bg-muted rounded-md overflow-hidden relative">
              <img
                src={selectedDoc.imageData}
                alt={selectedDoc.name}
                className="w-full h-full object-contain"
              />
              {selectedDoc.enhanced && (
                <Badge className="absolute top-2 left-2" variant="secondary">
                  Enhanced
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2">
              {!selectedDoc.enhanced ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleEnhanceImage(selectedDoc.id)}
                  disabled={isEnhancing}
                  data-testid="button-enhance-image"
                >
                  {isEnhancing ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Wand2 className="w-4 h-4 mr-2" />
                  )}
                  {isEnhancing ? "Enhancing..." : "Enhance Image"}
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRevertImage(selectedDoc.id)}
                  data-testid="button-revert-image"
                >
                  <X className="w-4 h-4 mr-2" />
                  Revert to Original
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setDocuments((prev) =>
                    prev.map((d) =>
                      d.id === selectedDoc.id ? { ...d, status: "pending" as const } : d
                    )
                  );
                  extractDocument.mutate(selectedDoc);
                }}
                disabled={selectedDoc.status === "processing" || !aiEnabled}
                data-testid="button-reextract"
              >
                {aiEnabled ? "Re-extract" : "AI Off"}
              </Button>
            </div>

            {selectedDoc.status === "processing" && (
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                  <span className="text-sm">Extracting information...</span>
                </div>
              </Card>
            )}

            {selectedDoc.status === "error" && (
              <Card className="p-4 border-destructive/50">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm">{selectedDoc.error}</span>
                </div>
              </Card>
            )}

            {selectedDoc.status === "completed" && selectedDoc.extractedFields && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h4 className="text-sm font-medium">Extracted Fields</h4>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copySelectedFields}
                    disabled={selectedFields.size === 0}
                    data-testid="button-copy-fields"
                  >
                    <ClipboardCopy className="w-3 h-3 mr-1" />
                    Copy Selected ({selectedFields.size})
                  </Button>
                </div>

                <div className="space-y-2">
                  {selectedDoc.extractedFields.map((field) => (
                    <Card
                      key={field.fieldName}
                      className="p-3 hover-elevate active-elevate-2"
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={selectedFields.has(field.fieldName)}
                          onCheckedChange={() =>
                            toggleFieldSelection(field.fieldName)
                          }
                          data-testid={`checkbox-field-${field.fieldName}`}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="text-xs font-medium text-muted-foreground">
                              {field.fieldName}
                            </span>
                            {getConfidenceIcon(field.confidence)}
                          </div>
                          {editingField === field.fieldName ? (
                            <div className="flex items-center gap-2">
                              <Input
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="h-8 text-sm"
                                autoFocus
                                data-testid={`input-edit-${field.fieldName}`}
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                className="shrink-0"
                                onClick={saveFieldEdit}
                                data-testid={`button-save-${field.fieldName}`}
                              >
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="shrink-0"
                                onClick={() => setEditingField(null)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-mono">
                                {field.value}
                              </span>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="shrink-0 opacity-50 hover:opacity-100"
                                onClick={() => handleEditField(field)}
                                data-testid={`button-edit-${field.fieldName}`}
                              >
                                <Pencil className="w-3 h-3" />
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div
              className="border-2 border-dashed border-muted rounded-lg p-4 text-center"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              data-testid="upload-zone-small"
            >
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={startCamera}
                  data-testid="button-take-photo-small"
                >
                  <Camera className="w-4 h-4 mr-1" />
                  Take Photo
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="button-upload-file-small"
                >
                  <Upload className="w-4 h-4 mr-1" />
                  Upload
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {documents.map((doc) => (
                <Card
                  key={doc.id}
                  className="overflow-hidden cursor-pointer hover-elevate active-elevate-2"
                  onClick={() => setSelectedDoc(doc)}
                  data-testid={`doc-card-${doc.id}`}
                >
                  <div className="aspect-[4/3] bg-muted relative">
                    <img
                      src={doc.imageData}
                      alt={doc.name}
                      className="w-full h-full object-cover"
                    />
                    {doc.status === "processing" && (
                      <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-primary" />
                      </div>
                    )}
                    {doc.status === "completed" && (
                      <Badge className="absolute top-2 right-2 gap-1" variant="secondary">
                        <CheckCircle2 className="w-3 h-3" />
                        {doc.extractedFields?.length}
                      </Badge>
                    )}
                    {doc.status === "error" && (
                      <Badge className="absolute top-2 right-2" variant="destructive">
                        Error
                      </Badge>
                    )}
                    <Button
                      size="icon"
                      variant="secondary"
                      className="absolute bottom-2 right-2 w-7 h-7"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(doc.id);
                      }}
                      data-testid={`button-delete-${doc.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                  <div className="p-2">
                    <p className="text-xs truncate">{doc.name}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </ScrollArea>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFileUpload(e.target.files)}
        data-testid="input-file-upload"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => handleFileUpload(e.target.files)}
        data-testid="input-camera-capture"
      />
    </div>
  );
}
