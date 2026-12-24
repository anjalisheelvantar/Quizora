
    import { useState, useRef, useEffect } from "react";
    import { useNavigate } from "react-router-dom";
    import { createWorker } from "tesseract.js";
    import * as pdfjsLib from "pdfjs-dist";
    import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
    import mammoth from "mammoth";

    import {
    BookOpen,
    Sparkles,
    Send,
    ArrowLeft,
    Bot,
    UserRound,
    Trash2,
    Lightbulb,
    MessageCircle,
    LoaderCircle,
    GraduationCap,
    Camera,
    ImagePlus,
    ScanText,
    X,
    FileText,
    FileUp,
    Paperclip
    } from "lucide-react";

    import "./DoubtSolver.css";

    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

    const API_URL = "http://localhost:5000/api";

    const suggestions = [
    "Explain the difference between SQL and NoSQL.",
    "What is artificial intelligence?",
    "Explain React hooks with examples.",
    "What is a primary key in DBMS?"
    ];

    function DoubtSolver() {
    const navigate = useNavigate();

    // Refs
    const messagesEndRef = useRef(null);
    const textareaRef = useRef(null);
    const cameraInputRef = useRef(null);
    const imageInputRef = useRef(null);
    const documentInputRef = useRef(null);
    const videoRef = useRef(null);
    const cameraStreamRef = useRef(null);

    // User and chat states
    const [user, setUser] = useState({});
    const [subject, setSubject] = useState("General");
    const [question, setQuestion] = useState("");
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Image OCR states
    const [scanImage, setScanImage] = useState(null);
    const [scanPreview, setScanPreview] = useState("");
    const [scanning, setScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState(0);
    const [scanError, setScanError] = useState("");

    // Document states
    const [documentFile, setDocumentFile] = useState(null);
    const [documentText, setDocumentText] = useState("");
    const [documentLoading, setDocumentLoading] = useState(false);
    const [documentProgress, setDocumentProgress] = useState("");
    const [documentError, setDocumentError] = useState("");

    // Live camera states
    const [cameraOpen, setCameraOpen] = useState(false);
    const [cameraError, setCameraError] = useState("");

    // Authentication
    useEffect(() => {
        const storedUser = localStorage.getItem("quizoraUser");
        const token = localStorage.getItem("quizoraToken");

        if (!storedUser || !token) {
        navigate("/");
        return;
        }

        try {
        const parsedUser = JSON.parse(storedUser);

        if (parsedUser.role !== "student") {
            navigate(parsedUser.role === "admin" ? "/admin" : "/teacher");
            return;
        }

        setUser(parsedUser);
        } catch {
        localStorage.removeItem("quizoraUser");
        localStorage.removeItem("quizoraToken");
        navigate("/");
        }
    }, [navigate]);

    // Scroll chat to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
        behavior: "smooth"
        });
    }, [messages, loading]);

    // Release image preview memory
    useEffect(() => {
        if (!scanPreview) return;

        return () => URL.revokeObjectURL(scanPreview);
    }, [scanPreview]);

    // Attach live camera stream to video
    useEffect(() => {
        if (cameraOpen && videoRef.current && cameraStreamRef.current) {
        videoRef.current.srcObject = cameraStreamRef.current;
        videoRef.current.play().catch(console.error);
        }
    }, [cameraOpen]);

    // Stop camera if component closes
    useEffect(() => {
        return () => {
        if (cameraStreamRef.current) {
            cameraStreamRef.current.getTracks().forEach(track => track.stop());
            cameraStreamRef.current = null;
        }
        };
    }, []);

    // Start webcam
    const startCamera = async () => {
        setCameraError("");

        if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
            "Camera unavailable. Please open QUIZORA using localhost or HTTPS."
        );
        return;
        }

        try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 }
            },
            audio: false
        });

        cameraStreamRef.current = stream;
        setCameraOpen(true);
        } catch (err) {
        console.error("Camera error:", err);

        setCameraError(
            err.name === "NotAllowedError"
            ? "Camera permission denied. Allow camera access in Chrome settings."
            : err.name === "NotFoundError"
            ? "No webcam was found. Connect or enable your camera."
            : "Unable to access your webcam. Check whether another application is using it."
        );
        }
    };

    // Stop webcam
    const stopCamera = () => {
        if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach(track => track.stop());
        cameraStreamRef.current = null;
        }

        setCameraOpen(false);
    };

    // Capture webcam image
    const captureCameraImage = () => {
        const video = videoRef.current;

        if (!video || !video.videoWidth) {
        setCameraError("Camera is not ready. Please wait a moment.");
        return;
        }

        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext("2d");

        if (!context) {
        setCameraError("Unable to capture image.");
        return;
        }

        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(blob => {
        if (!blob) {
            setCameraError("Unable to capture image. Please try again.");
            return;
        }

        const file = new File(
            [blob],
            `camera-scan-${Date.now()}.jpg`,
            { type: "image/jpeg" }
        );

        setScanImage(file);
        setScanPreview(URL.createObjectURL(file));
        setScanProgress(0);
        setScanError("");

        stopCamera();
        }, "image/jpeg", 0.92);
    };

    // Handle uploaded image
    const handleImageSelected = (event) => {
        const file = event.target.files?.[0];
        event.target.value = "";

        if (!file) return;

        if (!file.type.startsWith("image/")) {
        setScanError("Please select a valid image.");
        return;
        }


        setScanImage(file);
        setScanPreview(URL.createObjectURL(file));
        setScanProgress(0);
        setScanError("");
        setDocumentError("");
    };

    // Remove image
    const removeScanImage = () => {
        if (scanning) return;

        setScanImage(null);
        setScanPreview("");
        setScanProgress(0);
        setScanError("");

        if (cameraInputRef.current) cameraInputRef.current.value = "";
        if (imageInputRef.current) imageInputRef.current.value = "";
    };

    // OCR extraction
    const extractTextFromImage = async () => {
        if (!scanImage || scanning) return;

        setScanning(true);
        setScanProgress(0);
        setScanError("");

        let worker;

        try {
        worker = await createWorker("eng", 1, {
            logger: (message) => {
            if (message.status === "recognizing text") {
                setScanProgress(Math.round(message.progress * 100));
            }
            }
        });

        const result = await worker.recognize(scanImage);
        const extractedText = result.data.text.trim();

        if (!extractedText) {
            setScanError(
            "No readable text found. Try a clearer image with better lighting."
            );
            return;
        }

        setDocumentFile(scanImage);
        setDocumentText(extractedText);

        setDocumentProgress("Image text extracted successfully.");

        removeScanImage();
        } catch (err) {
        console.error("OCR error:", err);
        setScanError("Unable to scan this image. Please try another image.");
        } finally {
        if (worker) await worker.terminate();
        setScanning(false);
        }
    };

    // PDF extraction
    const extractPdfText = async (file) => {
        const buffer = await file.arrayBuffer();

        const pdf = await pdfjsLib.getDocument({
        data: new Uint8Array(buffer)
        }).promise;

        let extracted = "";

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        setDocumentProgress(
            `Reading PDF page ${pageNumber} of ${pdf.numPages}...`
        );

        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();

        const pageText = content.items
            .map(item => item.str || "")
            .join(" ");

        extracted += `\nPage ${pageNumber}:\n${pageText}\n`;
        }

        return extracted.trim();
    };

    // Word extraction
    const extractWordText = async (file) => {
        const buffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({
        arrayBuffer: buffer
        });

        return result.value.trim();
    };

    
    const handleDocumentSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["pdf", "docx", "txt"].includes(extension)) {
        setDocumentError("Supported formats: PDF, DOCX and TXT.");
        return;
    }

    if (documentLoading || loading) return;

    setDocumentLoading(true);
    setDocumentError("");
    setDocumentProgress("Uploading and reading document...");

    setDocumentFile(file);
    setDocumentText("");

    try {
        let extracted = "";

        if (extension === "pdf") {
        extracted = await extractPdfText(file);
        } else if (extension === "docx") {
        setDocumentProgress("Reading Word document...");
        extracted = await extractWordText(file);
        } else {
        setDocumentProgress("Reading text document...");
        extracted = await file.text();
        }

        if (!extracted.trim()) {
        throw new Error(
            "No readable text found. Scanned PDFs need OCR."
        );
        }

        setDocumentText(extracted);

        setDocumentProgress(
        `Successfully uploaded: ${file.name}`
        );

    } catch (err) {
        console.error("Upload error:", err);

        setDocumentFile(null);
        setDocumentText("");

        setDocumentError(
        err.message || "Unable to upload document."
        );

        setDocumentProgress("");
    } finally {
        setDocumentLoading(false);
    }
    };


    // Remove document
    const removeDocument = () => {
        if (documentLoading || scanning || loading) return;

        setDocumentFile(null);
        setDocumentText("");
        setDocumentProgress("");
        setDocumentError("");

        if (documentInputRef.current) {
        documentInputRef.current.value = "";
        }
    };

    // Send doubt to AI
    const sendQuestion = async (customQuestion) => {
        const text = (customQuestion ?? question).trim();

        if (!text && !documentText.trim()) {
        setError("Enter a question or upload a document first.");
        return;
        }

        if (loading || documentLoading || scanning) return;

        const finalQuestion = text ||
        "Please explain the uploaded document and its important concepts.";

        const token = localStorage.getItem("quizoraToken");

    const userMessage = {
    id: Date.now(),
    role: "user",
    content: finalQuestion,
    attachment: documentFile
        ? {
            name: documentFile.name,
            size: documentFile.size,
            type: documentFile.type
        }
        : scanImage
        ? {
            name: scanImage.name,
            size: scanImage.size,
            type: scanImage.type
        }
        : null
    };

        setMessages(previous => [...previous, userMessage]);
        setQuestion("");
        setError("");
        setLoading(true);

        const attachedText = documentText;

        try {
        const response = await fetch(
            `${API_URL}/student/doubt-solver`,
            {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                question: finalQuestion,
                subject,
                documentText: attachedText
            })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to get an answer.");
        }

        setMessages(previous => [
            ...previous,
            {
            id: Date.now() + 1,
            role: "assistant",
            content: data.answer
            }
        ]);

        setDocumentFile(null);
        setDocumentText("");
        setDocumentProgress("");

        if (documentInputRef.current) {
            documentInputRef.current.value = "";
        }
        } catch (err) {
        setError(err.message || "Something went wrong. Please try again.");
        } finally {
        setLoading(false);
        textareaRef.current?.focus();
        }
    };

    // Clear chat
    const clearChat = () => {
        if (loading) return;

        setMessages([]);
        setQuestion("");
        setError("");
    };

    // Format AI response
    const formatAnswer = (content) => {
        return content.split("\n").map((line, index) => {
        const trimmed = line.trim();

        if (!trimmed) {
            return <div key={index} className="answer-line-space" />;
        }

        if (trimmed.startsWith("### ")) {
            return <h4 key={index}>{trimmed.slice(4)}</h4>;
        }

        if (trimmed.startsWith("## ")) {
            return <h3 key={index}>{trimmed.slice(3)}</h3>;
        }

        if (trimmed.startsWith("# ")) {
            return <h3 key={index}>{trimmed.slice(2)}</h3>;
        }

        if (/^[-*]\s/.test(trimmed)) {
            return (
            <div key={index} className="answer-bullet">
                <span>•</span>
                <span>{trimmed.slice(2)}</span>
            </div>
            );
        }

        if (/^\d+[\.)]\s/.test(trimmed)) {
            return (
            <div key={index} className="answer-bullet">
                <span>{trimmed.match(/^\d+[\.)]/)[0]}</span>
                <span>{trimmed.replace(/^\d+[\.)]\s*/, "")}</span>
            </div>
            );
        }

        return <p key={index}>{trimmed}</p>;
        });
    };

    const firstName = user.name
        ? user.name.trim().split(" ")[0]
        : "Student";

    return (
        <div className="doubt-page">

        <header className="doubt-topbar">
            <button
            className="doubt-back-button"
            onClick={() => navigate("/student")}
            >
            <ArrowLeft size={19} />
            <span>Dashboard</span>
            </button>
        </header>

        <main className="doubt-main">

            <section className="doubt-heading">
            <div className="doubt-heading-icon">
                <Sparkles size={26} />
            </div>

            <span className="doubt-eyebrow">
                YOUR PERSONAL AI TUTOR
            </span>

            <h1>AI Doubt Solver</h1>

            <p>
                Stuck on something? Ask anything and get simple,
                step-by-step explanations to help you understand.
            </p>

            <div className="doubt-feature-tags">
                <span><Lightbulb size={15} /> Simple explanations</span>
                <span><GraduationCap size={15} /> Student friendly</span>
                <span><MessageCircle size={15} /> Ask follow-ups</span>
            </div>
            </section>

            <section className="doubt-chat-card">

            <div className="doubt-chat-header">
                <div className="doubt-chat-title">
                <div className="doubt-bot-avatar">
                    <Bot size={22} />
                </div>

                <div>
                    <strong>QUIZORA AI Tutor</strong>
                    <span><i /> Ready to help you learn</span>
                </div>
                </div>

                <button
                className="doubt-clear-button"
                onClick={clearChat}
                disabled={loading || messages.length === 0}
                title="Clear conversation"
                >
                <Trash2 size={17} />
                <span>Clear chat</span>
                </button>
            </div>

            <div className="doubt-messages">
    {documentFile && (
    <div className="doubt-message user-message">
        <div className="message-avatar">
        <UserRound size={18} />
        </div>

        <div className="message-body">
        <span className="message-author">You · Attachment</span>

        <div className="doubt-document-preview">
            <FileText size={24} />
            <div>
            <strong>{documentFile.name}</strong>
            <small>
                {documentText.length.toLocaleString()} characters extracted
            </small>
            </div>
        </div>
        </div>
    </div>
    )}
                {messages.length === 0 ? (
                <div className="doubt-welcome">
                    <div className="doubt-welcome-icon">
                    <Sparkles size={30} />
                    </div>

                    <h2>
                    Hi {firstName}! What would you like to learn?
                    </h2>

                    <p>
                    Choose a subject, type your doubt, and I'll
                    help you understand it step by step.
                    </p>

                    <div className="doubt-suggestions">
                    <span>TRY ASKING</span>

                    {suggestions.map(item => (
                        <button
                        key={item}
                        onClick={() => sendQuestion(item)}
                        disabled={loading}
                        >
                        <MessageCircle size={15} />
                        {item}
                        </button>
                    ))}
                    </div>
                </div>
                ) : (
                <div className="doubt-message-list">
                    {messages.map(message => (
                    <div
                        key={message.id}
                        className={`doubt-message ${
                        message.role === "user"
                            ? "user-message"
                            : "ai-message"
                        }`}
                    >
                        <div className="message-avatar">
                        {message.role === "user" ? (
                            <UserRound size={18} />
                        ) : (
                            <Bot size={19} />
                        )}
                        </div>

                        <div className="message-body">
                        <span className="message-author">
                            {message.role === "user"
                            ? "You"
                            : "QUIZORA AI"}
                        </span>

                        <div className="message-content">
                            {message.role === "assistant" ? (
                            formatAnswer(message.content)
                            ) : (
                            <>
                                <p>{message.content}</p>

                                {message.attachment && (
                                <div className="doubt-attachment-label">
                                    <FileText size={20} />
                                    <div>
                                    <strong>{message.attachment.name}</strong>
                                    <small>
                                        {(message.attachment.size / 1024).toFixed(1)} KB
                                    </small>
                                    </div>
                                </div>
                                )}
                            </>
                            )}
                        </div>
                        </div>
                    </div>
                    ))}
                </div>
                )}

                {loading && (
                <div className="doubt-typing">
                    <div className="message-avatar">
                    <Bot size={19} />
                    </div>

                    <div className="typing-content">
                    <strong>QUIZORA AI is thinking...</strong>

                    <div className="typing-dots">
                        <span />
                        <span />
                        <span />
                    </div>
                    </div>
                </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {error && (
                <div className="doubt-error">
                {error}
                <button onClick={() => setError("")}>Dismiss</button>
                </div>
            )}

            <div className="doubt-input-area">

                <div className="doubt-subject-row">
                <label htmlFor="doubt-subject">SUBJECT</label>

                <select
                    id="doubt-subject"
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    disabled={loading}
                >
                    <option>General</option>
                    <option>Computer Science</option>
                    <option>Programming</option>
                    <option>DBMS</option>
                    <option>Data Structures</option>
                    <option>Artificial Intelligence</option>
                    <option>Mathematics</option>
                    <option>Science</option>
                    <option>English</option>
                    <option>Other</option>
                </select>
                </div>

                {/* Upload inputs */}
                <div className="doubt-scan-tools">

                <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    hidden
                    onChange={handleImageSelected}
                />

                <input
                    ref={imageInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handleImageSelected}
                />

                <input
                    ref={documentInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt"
                    hidden
                    onChange={handleDocumentSelected}
                />

                <button
                    type="button"
                    className="doubt-scan-button"
                    onClick={startCamera}
                    disabled={scanning || loading || documentLoading}
                >
                    <Camera size={18} />
                    Scan with camera
                </button>

                <button
                    type="button"
                    className="doubt-upload-button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={scanning || loading || documentLoading}
                >
                    <ImagePlus size={18} />
                    Upload image
                </button>

                <button
                    type="button"
                    className="doubt-upload-button"
                    onClick={() => documentInputRef.current?.click()}
                    disabled={scanning || loading || documentLoading}
                >
                    <FileUp size={18} />
                    Upload document
                </button>

                </div>

                {/* Camera image preview */}
                {scanPreview && (
                <div className="doubt-scan-preview">

                    <div className="doubt-scan-preview-image">
                    <img src={scanPreview} alt="Selected doubt to scan" />
                    </div>

                    <div className="doubt-scan-preview-info">
                    <strong>Image ready to scan</strong>
                    <span>{scanImage?.name}</span>

                    <div className="doubt-scan-actions">
                        <button
                        type="button"
                        onClick={extractTextFromImage}
                        disabled={scanning}
                        >
                        {scanning ? (
                            <LoaderCircle size={16} className="doubt-spinner" />
                        ) : (
                            <ScanText size={16} />
                        )}

                        {scanning
                            ? `Scanning ${scanProgress}%`
                            : "Extract text"}
                        </button>

                        <button
                        type="button"
                        className="doubt-remove-image"
                        onClick={removeScanImage}
                        disabled={scanning}
                        >
                        <X size={16} />
                        Remove
                        </button>
                    </div>

                    {scanning && (
                        <div className="doubt-scan-progress">
                        <div style={{ width: `${scanProgress}%` }} />
                        </div>
                    )}
                    </div>
                </div>
                )}

                {scanError && (
                <div className="doubt-scan-error">
                    {scanError}
                    <button onClick={() => setScanError("")}>
                    Dismiss
                    </button>
                </div>
                )}

                {/* Document preview */}
                {documentFile && (
                <div className="doubt-document-preview">
                    <div className="doubt-document-icon">
                    <FileText size={23} />
                    </div>

                    <div className="doubt-document-info">
                    <strong>{documentFile.name}</strong>
                    <span>{documentProgress}</span>

                    <small>
                        {documentText.length.toLocaleString()} characters extracted from all readable pages
                    </small>
                    </div>

                    <button
                    type="button"
                    onClick={removeDocument}
                    disabled={loading || documentLoading}
                    title="Remove attachment"
                    >
                    <X size={18} />
                    </button>
                </div>
                )}

                {documentLoading && (
                <div className="doubt-document-loading">
                    <LoaderCircle size={17} className="doubt-spinner" />
                    {documentProgress}
                </div>
                )}

                {documentError && (
                <div className="doubt-scan-error">
                    {documentError}
                    <button onClick={() => setDocumentError("")}>
                    Dismiss
                    </button>
                </div>
                )}

                {/* Question input */}
                <div className="doubt-input-box">
                <textarea
                    ref={textareaRef}
                    placeholder="Ask your doubt here or upload a document..."
                    value={question}
                    rows={3}
                    disabled={loading}
                    onChange={e => setQuestion(e.target.value)}
                    onKeyDown={e => {
                    if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        sendQuestion();
                    }
                    }}
                />

                <div className="doubt-input-footer">
                    <span>
                    {question.length.toLocaleString()} characters · Shift + Enter for new line
                    </span>

                    <button
                    onClick={() => sendQuestion()}
                    disabled={
                        (!question.trim() && !documentText.trim()) ||
                        loading ||
                        documentLoading ||
                        scanning
                    }
                    >
                    {loading ? (
                        <LoaderCircle size={18} className="doubt-spinner" />
                    ) : (
                        <Send size={17} />
                    )}

                    <span>Ask AI</span>
                    </button>
                </div>
                </div>

                <p className="doubt-disclaimer">
                <Sparkles size={13} />
                AI can make mistakes. Verify important information
                with your study materials.
                </p>
            </div>
            </section>

            {/* LIVE WEBCAM MODAL */}
            {cameraOpen && (
            <div className="doubt-camera-overlay">
                <div className="doubt-camera-modal">

                <div className="doubt-camera-header">
                    <div>
                    <Camera size={21} />
                    <strong>Scan Your Doubt</strong>
                    </div>

                    <button onClick={stopCamera}>
                    <X size={21} />
                    </button>
                </div>

                <p>
                    Position your question in front of the camera
                    and capture a clear image.
                </p>

                <div className="doubt-camera-video">
                    <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    />
                </div>

                {cameraError && (
                    <div className="doubt-scan-error">
                    {cameraError}
                    </div>
                )}

                <div className="doubt-camera-actions">
                    <button
                    className="doubt-camera-cancel"
                    onClick={stopCamera}
                    >
                    Cancel
                    </button>

                    <button
                    className="doubt-camera-capture"
                    onClick={captureCameraImage}
                    >
                    <Camera size={18} />
                    Capture Image
                    </button>
                </div>

                </div>
            </div>
            )}

        </main>
        </div>
    );
    }

    export default DoubtSolver;
