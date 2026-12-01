export function formatPropertyAddress(property = {}) {
    return `${property.L_Address || ''}, ${property.L_City || ''}, ${property.L_State || ''} ${property.L_Zip || ''}`
        .replace(/^,\s*|\s*,\s*$/, '')
        .trim();
}

export function calculateTotalBaths(property = {}) {
    if (property.LM_Dec_3 !== null && property.LM_Dec_3 !== undefined && property.LM_Dec_3 !== '') {
        const parsed = Number(property.LM_Dec_3);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 'N/A';
    }

    const fullBaths = Number(property.L_Keyword2 || 0);
    const halfBaths = Number(property.BathroomsHalf || 0);
    const total = fullBaths + (halfBaths * 0.5);
    return total > 0 ? total : 'N/A';
}