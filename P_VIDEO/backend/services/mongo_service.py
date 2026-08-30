import os
import datetime
from typing import List, Dict, Any, Optional

try:
    from pymongo import MongoClient
except ImportError:
    MongoClient = None

class MongoService:
    def __init__(self):
        self.uri = os.environ.get("MONGODB_URI")
        self.client = None
        self.db = None

        if self.uri and MongoClient:
            try:
                self.client = MongoClient(self.uri, serverSelectionTimeoutMS=3000)
                self.db = self.client.get_database("parallel_video_rendering")
            except Exception as e:
                print(f"[MongoService] Connection error: {e}")

    def is_connected(self) -> bool:
        if self.db is None:
            return False
        try:
            self.client.admin.command('ping')
            return True
        except Exception:
            return False

    def save_rendering_result(self, result_data: Dict[str, Any]) -> bool:
        if not self.is_connected():
            return False
        try:
            doc = {
                **result_data,
                "created_at": datetime.datetime.utcnow()
            }
            self.db.performance_results.insert_one(doc)
            return True
        except Exception as e:
            print(f"[MongoService] Insert error: {e}")
            return False

    def get_rendering_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        if not self.is_connected():
            return []
        try:
            cursor = self.db.performance_results.find({}, {"_id": 0}).sort("created_at", -1).limit(limit)
            return list(cursor)
        except Exception as e:
            print(f"[MongoService] Fetch error: {e}")
            return []

mongo_service = MongoService()
