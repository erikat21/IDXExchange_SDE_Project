import React from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import PropertyImageCarousel from './PropertyImageCarousel';
import { formatPropertyAddress, calculateTotalBaths } from '../utils/propertyFormatters';

export default function PropertyCard({ property, isFav = false, onToggleFav }) {
    const navigate = useNavigate();
    const listingId = property.id || property.L_ListingID;

    const price = property.L_SystemPrice || 0;
    const address = formatPropertyAddress(property);
    const beds = property.L_Keyword2 ?? 'N/A';
    const baths = calculateTotalBaths(property);
    const sqft = property.LM_Int2_3 ?? 'N/A';

    const handleHeartClick = (e) => {
        e.stopPropagation();
        if (onToggleFav) {
            onToggleFav(listingId);
        }
    };

    return (
        <div style={cardStyle}>
            <button
                type="button"
                onClick={handleHeartClick}
                style={heartButtonStyle}
                aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                title={isFav ? 'Remove from favorites' : 'Add to favorites'}
            >
                {isFav ? '♥' : '♡'}
            </button>

            <PropertyImageCarousel photos={property.L_Photos || property.photos} />

            <div
                onClick={() => navigate(`/property/${listingId}`)}
                style={{ padding: '16px', cursor: 'pointer' }}
            >
                <h3 style={{ margin: '0 0 8px 0', fontSize: '1.2rem', color: '#28a745' }}>
                    ${Number(price).toLocaleString()}
                </h3>
                <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', color: '#333' }}>
                    {address || 'Address unavailable'}
                </p>
                <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
                    {beds} beds · {baths} baths · {sqft} sqft
                </p>
            </div>
        </div>
    );
}

PropertyCard.propTypes = {
    property: PropTypes.shape({
        id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        L_ListingID: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        L_Address: PropTypes.string,
        L_City: PropTypes.string,
        L_State: PropTypes.string,
        L_Zip: PropTypes.string,
        L_SystemPrice: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        L_Keyword2: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        LM_Dec_3: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        BathroomsHalf: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        LM_Int2_3: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
        L_Photos: PropTypes.oneOfType([PropTypes.array, PropTypes.string]),
        photos: PropTypes.oneOfType([PropTypes.array, PropTypes.string]),
    }).isRequired,
    isFav: PropTypes.bool,
    onToggleFav: PropTypes.func,
};

const cardStyle = {
    position: 'relative',
    width: '280px',
    border: '1px solid #dee2e6',
    borderRadius: '8px',
    overflow: 'hidden',
    backgroundColor: '#fff',
    boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
};

const heartButtonStyle = {
    position: 'absolute',
    top: '10px',
    right: '10px',
    zIndex: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    border: 'none',
    borderRadius: '50%',
    width: '34px',
    height: '34px',
    fontSize: '16px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 2px 4px rgba(0, 0, 0, 0.25)',
    padding: 0,
};