import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';

import { createLogEntry } from './API';

const LogEntryForm = ({ location, onClose, getToken }) => {
  const [loading, setLoading] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [error, setError] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const { register, handleSubmit, setValue } = useForm();

  useEffect(() => {
    const fetchLocationName = async () => {
      try {
        setFetchingLocation(true);
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${location.latitude}&lon=${location.longitude}`
        );
        const data = await response.json();
        const address = data.address || {};
        const city = address.city || address.town || address.village || address.suburb || '';
        const country = address.country || '';
        const cleanTitle = city ? `${city}, ${country}` : country;
        
        if (cleanTitle) {
          setValue('title', cleanTitle);
        }
      } catch (err) {
        console.error('Geocoding error:', err);
      } finally {
        setFetchingLocation(false);
      }
    };

    fetchLocationName();
  }, [location, setValue]);

  const uploadImage = async () => {
    if (!imageFile) return '';
    console.log('Uploading image to Cloudinary...', imageFile.name);
    
    const formData = new FormData();
    formData.append('file', imageFile);
    formData.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);

    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );
      const data = await response.json();
      console.log('Cloudinary response:', data);
      if (data.error) throw new Error(data.error.message);
      return data.secure_url;
    } catch (err) {
      console.error('Cloudinary upload error:', err);
      throw new Error(`Image upload failed: ${err.message}`);
    }
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      setError('');
      console.log('Form data submitted:', data);
      
      const [imageUrl, token] = await Promise.all([
        uploadImage(),
        getToken()
      ]);
      console.log('Auth token received:', !!token);
      
      const entry = {
        ...data,
        image: imageUrl,
        latitude: location.latitude,
        longitude: location.longitude,
      };
      console.log('Sending final entry to backend:', entry);

      const result = await createLogEntry(token, entry);
      console.log('Backend result:', result);
      onClose();
    } catch (error) {
      console.error('Submission error:', error);
      setError(error.message);
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 p-4 min-w-[300px] bg-white rounded-xl shadow-2xl">
      { error ? (
        <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg">
          {error}
        </div>
      ) : null}
      
      <div>
        <label className="block mb-1 text-xs font-semibold uppercase tracking-wider text-gray-500">Title</label>
        <input 
          required 
          {...register('title')} 
          placeholder={fetchingLocation ? "Detecting location..." : "Where did you go?"}
          className={`w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all ${fetchingLocation ? 'bg-gray-50 text-gray-400 animate-pulse' : ''}`}
        />
      </div>

      <div>
        <label className="block mb-1 text-xs font-semibold uppercase tracking-wider text-gray-500">Comments</label>
        <textarea 
          rows={2} 
          {...register('comments')} 
          placeholder="Any quick thoughts?"
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
        ></textarea>
      </div>

      <div>
        <label className="block mb-1 text-xs font-semibold uppercase tracking-wider text-gray-500">Description</label>
        <textarea 
          rows={3} 
          {...register('description')} 
          placeholder="Tell the story..."
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
        ></textarea>
      </div>

      <div>
        <label className="block mb-1 text-xs font-semibold uppercase tracking-wider text-gray-500">Photo</label>
        <input 
          type="file" 
          accept="image/*"
          onChange={(e) => setImageFile(e.target.files[0])}
          className="block w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 transition-all"
        />
      </div>

      <div>
        <label className="block mb-1 text-xs font-semibold uppercase tracking-wider text-gray-500">Visit Date</label>
        <input 
          type="date" 
          required 
          {...register('visitDate')} 
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
        />
      </div>

      <button 
        disabled={loading}
        className="w-full py-3 mt-2 text-sm font-bold text-white bg-blue-600 rounded-lg shadow-lg shadow-blue-200 hover:bg-blue-700 disabled:bg-gray-400 disabled:shadow-none transition-all active:scale-95"
      >
        {loading ? 'Processing...' : 'Save Adventure'}
      </button>
    </form>
  );
};

export default LogEntryForm;