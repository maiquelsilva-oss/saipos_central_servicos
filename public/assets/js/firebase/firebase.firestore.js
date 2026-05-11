/* 
   Firebase Firestore Service
   Responsibility: Handle all database read operations.
*/
import { 
    getFirestore, 
    collection, 
    getDocs, 
    getDoc,
    addDoc,
    setDoc,
    doc,
    updateDoc,
    serverTimestamp,
    query, 
    where,
    orderBy,
    collectionGroup,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/9.22.1/firebase-firestore.js";
import { app } from "./firebase.app.js";

const db = getFirestore(app);

// LOG DE ALTA VISIBILIDADE PARA DIAGNÓSTICO
console.log("%c🚀 FIREBASE ATIVO NO PROJETO: " + db.app.options.projectId, "color: #fff; background: #3b82f6; padding: 5px 10px; border-radius: 5px; font-weight: bold;");

/**
 * Fetch all documents from a specific collection with optional ordering
 */
export const getAllDocuments = async (collectionName, orderByField = null) => {
    try {
        const colRef = collection(db, collectionName);
        let q = colRef;
        
        if (orderByField) {
            q = query(colRef, orderBy(orderByField, "asc"));
        }
        
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error(`Erro ao buscar coleção ${collectionName}:`, error);
        throw error;
    }
};

/**
 * Fetch all documents from a collection group (e.g., all 'subgrupos' across all groups)
 */
export const getAllFromCollectionGroup = async (collectionId, orderByField = null) => {
    try {
        const colRef = collectionGroup(db, collectionId);
        let q = colRef;
        if (orderByField) {
            q = query(colRef, orderBy(orderByField, "asc"));
        }
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ 
            id: doc.id, 
            ...doc.data(),
            parentPath: doc.ref.parent.path,
            parentId: doc.ref.parent.parent ? doc.ref.parent.parent.id : null
        }));
    } catch (error) {
        console.error(`Erro ao buscar collectionGroup ${collectionId}:`, error);
        throw error;
    }
};

/**
 * Check if a document with a specific field value already exists
 */
export const checkDuplicate = async (collectionName, field, value, isCollectionGroup = false) => {
    try {
        const colRef = isCollectionGroup ? collectionGroup(db, collectionName) : collection(db, collectionName);
        const q = query(colRef, where(field, "==", value));
        const snapshot = await getDocs(q);
        return !snapshot.empty;
    } catch (error) {
        console.error("Erro ao verificar duplicidade:", error);
        return false;
    }
};

/**
 * Add a new document using the 'nome' field as the Document ID
 */
export const addDocument = async (collectionName, data, manualId = null) => {
    try {
        const payload = {
            ...data,
            criadoEm: serverTimestamp(),
            modificadoEm: serverTimestamp()
        };

        if (manualId || data.nome) {
            const documentId = manualId || data.nome;
            const docRef = doc(db, collectionName, documentId);
            await setDoc(docRef, payload);
            console.log(`✅ Documento [${documentId}] criado com sucesso em [${collectionName}].`);
            return { id: documentId };
        } else {
            // Se não houver ID manual nem campo 'nome', usa o ID automático do Firebase
            const docRef = await addDoc(collection(db, collectionName), payload);
            console.log(`✅ Documento criado com ID automático [${docRef.id}] em [${collectionName}].`);
            return { id: docRef.id };
        }
    } catch (error) {
        console.error(`Erro ao adicionar documento em ${collectionName}:`, error);
        throw error;
    }
};

/**
 * Update an existing document
 */
export const updateDocument = async (collectionName, docId, data) => {
    try {
        const docRef = doc(db, collectionName, docId);
        return await updateDoc(docRef, {
            ...data,
            modificadoEm: serverTimestamp()
        });
    } catch (error) {
        console.error(`Erro ao atualizar documento ${docId} em ${collectionName}:`, error);
        throw error;
    }
};

/**
 * Fetch a single document by ID
 */
export const getDocument = async (collectionName, docId) => {
    try {
        const docRef = doc(db, collectionName, docId);
        const snapshot = await getDoc(docRef);
        
        if (snapshot.exists()) {
            return { id: snapshot.id, ...snapshot.data() };
        }
        return null;
    } catch (error) {
        console.error(`Erro ao buscar documento ${docId} em ${collectionName}:`, error);
        throw error;
    }
};

/**
 * Alias for getAllDocuments
 */
export const getDocuments = async (collectionName, orderByField = null) => {
    return await getAllDocuments(collectionName, orderByField);
};

/**
 * Query documents with filters
 */
export const queryDocuments = async (collectionName, filters = null, limitCount = 100) => {
    try {
        const colRef = collection(db, collectionName);
        let q = colRef;
        
        if (filters && Array.isArray(filters)) {
            // Se for um array de 3 elementos [campo, operador, valor]
            if (filters.length === 3 && typeof filters[0] === 'string') {
                q = query(colRef, where(filters[0], filters[1], filters[2]));
            } else {
                // TODO: Suporte a múltiplos filtros se necessário
            }
        }
        
        const snapshot = await getDocs(q);
        return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error(`Erro ao consultar ${collectionName}:`, error);
        throw error;
    }
};

/**
 * Set or Update a document with a specific ID
 */
export const setDocument = async (collectionName, docId, data) => {
    try {
        const docRef = doc(db, collectionName, docId);
        await setDoc(docRef, {
            ...data,
            modificadoEm: serverTimestamp()
        }, { merge: true });
        return { id: docId };
    } catch (error) {
        console.error(`Erro ao definir documento ${docId} em ${collectionName}:`, error);
        throw error;
    }
};

/**
 * Delete a document
 */
export const deleteDocument = async (collectionName, docId) => {
    try {
        const docRef = doc(db, collectionName, docId);
        await deleteDoc(docRef);
        console.log(`✅ Documento ${docId} removido de ${collectionName}.`);
        return true;
    } catch (error) {
        console.error(`Erro ao remover documento ${docId} em ${collectionName}:`, error);
        throw error;
    }
};

export { db };
