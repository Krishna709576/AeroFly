
import React, { useState } from 'react';
import { useAppData } from '../../hooks/useAppData';
import { StarIcon } from '../../components/icons';
import { Button } from '../../components/Button';
import { Booking } from '../../types';

interface RatingFormProps {
    booking: Booking;
    onSubmit: () => void;
}

const StarRating: React.FC<{ rating: number; setRating: (r: number) => void }> = ({ rating, setRating }) => {
    return (
        <div className="flex justify-center space-x-1">
            {[1, 2, 3, 4, 5].map((star) => (
                <button key={star} onClick={() => setRating(star)} className="focus:outline-none" aria-label={`Rate ${star} stars`}>
                    <StarIcon
                        className={`w-8 h-8 transition-colors ${
                            star <= rating ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-300'
                        }`}
                        fill={star <= rating ? 'currentColor' : 'none'}
                    />
                </button>
            ))}
        </div>
    );
};


export const RatingForm: React.FC<RatingFormProps> = ({ booking, onSubmit }) => {
    const { rateBooking } = useAppData();
    const [rating, setRating] = useState(0);
    const [review, setReview] = useState('');

    const handleSubmit = () => {
        if (rating > 0) {
            rateBooking(booking.id, rating, review);
            onSubmit();
        }
    };

    return (
        <div className="p-4 bg-gray-50 rounded-lg border space-y-4">
            <h4 className="text-md font-semibold text-center text-textPrimary">Rate this Service</h4>
            <StarRating rating={rating} setRating={setRating} />
            <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="Share your experience... (optional)"
                rows={3}
                className="w-full p-2 border border-gray-300 rounded-lg focus:ring-primary focus:border-primary text-sm"
                aria-label="Review text"
            />
            <Button onClick={handleSubmit} disabled={rating === 0} className="w-full">
                Submit Review
            </Button>
        </div>
    );
};
